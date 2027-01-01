import { ALL_TECH_ICONS } from '~/config/tech-icons'
import type { ActivityTheme, Block, SocialLink, StatsTheme, TrophyTheme } from '~/types'

/**
 * Pure helpers for prefilling a README document from a public GitHub profile
 * and syncing a username or card theme across every compatible block.
 *
 * Everything here is framework-free so it can be unit-tested on its own.
 */

export interface GitHubProfile {
  login: string
  name: string | null
  bio: string | null
  blog: string | null
  twitter_username: string | null
}

export interface GitHubRepoSummary {
  name: string
  fork?: boolean
  stargazers_count?: number
  language?: string | null
}

const VALID_TECH_ICONS = new Set(ALL_TECH_ICONS)

const LANGUAGE_TO_ICON: Record<string, string> = {
  'typescript': 'ts',
  'javascript': 'js',
  'python': 'python',
  'go': 'go',
  'rust': 'rust',
  'java': 'java',
  'kotlin': 'kotlin',
  'swift': 'swift',
  'php': 'php',
  'ruby': 'ruby',
  'c': 'c',
  'c++': 'cpp',
  'c#': 'cs',
  'dart': 'dart',
  'lua': 'lua',
  'r': 'r',
  'scala': 'scala',
  'elixir': 'elixir',
  'haskell': 'haskell',
  'perl': 'perl',
  'zig': 'zig',
  'nim': 'nim',
  'ocaml': 'ocaml',
  'clojure': 'clojure',
  'crystal': 'crystal',
  'solidity': 'solidity',
  'julia': 'julia',
  'v': 'v',
  'vala': 'vala',
  'fortran': 'fortran',
  'matlab': 'matlab',
  'shell': 'bash',
  'bash': 'bash',
  'powershell': 'powershell',
  'vue': 'vue',
  'svelte': 'svelte',
  'astro': 'astro',
  'html': 'html',
  'css': 'css',
  'scss': 'sass',
  'sass': 'sass',
  'less': 'less',
  'dockerfile': 'docker',
  'nix': 'nix',
  'hcl': 'terraform',
  'cmake': 'cmake',
  'tex': 'latex',
  'markdown': 'md'
}

/**
 * Best-effort mapping from `StatsTheme` slugs to the `ActivityTheme` and
 * `TrophyTheme` catalogues, which use slightly different spellings.
 */
const ACTIVITY_THEME_MATCH: Partial<Record<StatsTheme, ActivityTheme>> = {
  'tokyonight': 'tokyo-night',
  'onedark': 'one-dark',
  'one_dark_pro': 'one-dark',
  'dracula': 'dracula',
  'nord': 'nord',
  'gruvbox': 'gruvbox',
  'radical': 'radical',
  'monokai': 'monokai',
  'merko': 'merko',
  'gotham': 'gotham',
  'nightowl': 'nightowl',
  'noctis_minimus': 'noctis-minimus',
  'cobalt': 'cobalt',
  'chartreuse-dark': 'chartreuse-dark',
  'material-palenight': 'material-palenight',
  'synthwave': 'synthwave-84',
  'github_dark': 'github-dark',
  'github_dark_dimmed': 'github-dark-dimmed',
  'react': 'react',
  'vue': 'vue',
  'highcontrast': 'high-contrast',
  'default': 'github-compact'
}

const TROPHY_THEME_MATCH: Partial<Record<StatsTheme, TrophyTheme>> = {
  tokyonight: 'tokyonight',
  onedark: 'onedark',
  one_dark_pro: 'onedark',
  dracula: 'dracula',
  nord: 'nord',
  gruvbox: 'gruvbox',
  radical: 'radical',
  monokai: 'monokai',
  algolia: 'algolia',
  apprentice: 'apprentice',
  aura: 'aura',
  aura_dark: 'aura',
  github_dark_dimmed: 'dark_dimmed',
  default: 'default'
}

const cloneBlocks = (blocks: Block[]): Block[] =>
  JSON.parse(JSON.stringify(blocks)) as Block[]

/** Accepts `@user`, `user`, or a full `https://github.com/user` URL. */
export function normalizeGitHubUsername(input: string): string {
  const trimmed = input.trim()
  if (!trimmed) return ''

  const urlMatch = trimmed.match(/^https?:\/\/(?:www\.)?github\.com\/([^/?#]+)/i)
  const raw = urlMatch?.[1] ?? trimmed
  return raw.replace(/^@/, '').replace(/\/.*$/, '').trim()
}

/** Finds the first configured GitHub username anywhere in the document. */
export function extractDocumentUsername(blocks: Block[]): string {
  for (const block of blocks) {
    if ('username' in block.props && typeof block.props.username === 'string') {
      const normalized = normalizeGitHubUsername(block.props.username)
      if (normalized) return normalized
    }
    if (block.type === 'socials') {
      const github = block.props.links.find(link => link.platform === 'github')
      const normalized = github ? normalizeGitHubUsername(github.value) : ''
      if (normalized) return normalized
    }
  }
  return ''
}

/** Maps a list of GitHub repo languages to ordered, deduplicated skillicons slugs. */
export function inferTechIcons(languages: Array<string | null | undefined>, max = 10): string[] {
  const counts = new Map<string, number>()

  for (const language of languages) {
    if (!language) continue
    const slug = LANGUAGE_TO_ICON[language.trim().toLowerCase()]
    if (!slug || !VALID_TECH_ICONS.has(slug)) continue
    counts.set(slug, (counts.get(slug) ?? 0) + 1)
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([slug]) => slug)
}

/** Applies a GitHub username across every block that references one. */
export function applyUsernameToBlocks(blocks: Block[], rawUsername: string): Block[] {
  const username = normalizeGitHubUsername(rawUsername)
  if (!username) return cloneBlocks(blocks)

  return cloneBlocks(blocks).map((block) => {
    switch (block.type) {
      case 'header':
      case 'stats':
      case 'activity':
      case 'trophies':
      case 'repos':
      case 'snake':
        block.props.username = username
        break
      case 'socials': {
        const githubLink = block.props.links.find(link => link.platform === 'github')
        if (githubLink) githubLink.value = username
        break
      }
    }
    return block
  })
}

/** Applies a unified card theme across every compatible graph and quote block. */
export function applyThemeToBlocks(blocks: Block[], theme: StatsTheme): Block[] {
  const activityTheme = ACTIVITY_THEME_MATCH[theme]
  const trophyTheme = TROPHY_THEME_MATCH[theme]

  return cloneBlocks(blocks).map((block) => {
    switch (block.type) {
      case 'stats':
      case 'repos':
      case 'quote':
        block.props.theme = theme
        break
      case 'activity':
        if (activityTheme) block.props.theme = activityTheme
        break
      case 'trophies':
        if (trophyTheme) block.props.theme = trophyTheme
        break
    }
    return block
  })
}

function upsertSocialLink(links: SocialLink[], platform: SocialLink['platform'], value: string): void {
  const trimmed = value.trim()
  if (!trimmed) return

  const existing = links.find(link => link.platform === platform)
  if (existing) {
    existing.value = trimmed
  } else {
    links.push({ platform, value: trimmed })
  }
}

/**
 * Hydrates the current document's blocks with data from a public GitHub profile
 * and its top repositories, without discarding the user's chosen layout.
 */
export function applyGitHubProfileToBlocks(
  blocks: Block[],
  profile: GitHubProfile,
  repos: GitHubRepoSummary[]
): Block[] {
  const username = normalizeGitHubUsername(profile.login)
  const displayName = profile.name?.trim() || username
  const bio = profile.bio?.trim() || ''

  const topRepos = repos
    .filter(repo => !repo.fork && repo.name.toLowerCase() !== username.toLowerCase())
    .sort((a, b) => (b.stargazers_count ?? 0) - (a.stargazers_count ?? 0))
    .slice(0, 4)
    .map(repo => repo.name)

  const inferredIcons = inferTechIcons(repos.map(repo => repo.language))

  return applyUsernameToBlocks(blocks, username).map((block) => {
    switch (block.type) {
      case 'header':
        if (displayName) block.props.name = displayName
        if (bio) block.props.tagline = bio
        break
      case 'banner':
        if (displayName && (!block.props.text.trim() || block.props.text === 'Your Name')) {
          block.props.text = displayName
        }
        break
      case 'about':
        if (bio) block.props.intro = bio
        break
      case 'repos':
        if (topRepos.length) block.props.repos = topRepos
        break
      case 'techStack':
        if (inferredIcons.length >= 2) block.props.icons = inferredIcons
        break
      case 'socials':
        upsertSocialLink(block.props.links, 'github', username)
        if (profile.twitter_username?.trim()) {
          upsertSocialLink(block.props.links, 'x', profile.twitter_username.trim())
        }
        if (profile.blog?.trim()) {
          upsertSocialLink(block.props.links, 'website', profile.blog.trim())
        }
        break
    }
    return block
  })
}

/**
 * Fetches a user's public profile and top owned repositories directly from the
 * GitHub REST API in the browser — no backend or authentication required.
 */
export async function fetchGitHubProfile(rawUsername: string): Promise<{
  profile: GitHubProfile
  repos: GitHubRepoSummary[]
}> {
  const username = normalizeGitHubUsername(rawUsername)
  if (!username) throw new Error('Enter a GitHub username first.')

  const headers = { Accept: 'application/vnd.github+json' }
  const encoded = encodeURIComponent(username)

  const profileResponse = await fetch(`https://api.github.com/users/${encoded}`, { headers })
  if (profileResponse.status === 404) {
    throw new Error(`No GitHub user found for “${username}”.`)
  }
  if (profileResponse.status === 403) {
    throw new Error('GitHub API rate limit reached. Try again later, or use “Apply username only”.')
  }
  if (!profileResponse.ok) {
    throw new Error(`GitHub returned ${profileResponse.status}. Try again in a moment.`)
  }

  const profile = await profileResponse.json() as GitHubProfile

  let repos: GitHubRepoSummary[] = []
  try {
    const reposResponse = await fetch(
      `https://api.github.com/users/${encoded}/repos?sort=updated&per_page=20&type=owner`,
      { headers }
    )
    if (reposResponse.ok) {
      repos = await reposResponse.json() as GitHubRepoSummary[]
    }
  } catch {
    // Repo enrichment is optional; still apply the profile if this call fails.
  }

  return { profile, repos }
}
