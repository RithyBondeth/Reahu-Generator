import { describe, expect, it } from 'vitest'
import { createBlock, starterBlocks } from '~/core/blocks'
import {
  applyGitHubProfileToBlocks,
  applyThemeToBlocks,
  applyUsernameToBlocks,
  extractDocumentUsername,
  inferTechIcons,
  normalizeGitHubUsername,
  parseBlocks,
  parseBlocksJson,
  serializeBlocksJson
} from '~/core/document'
import { renderReadme } from '~/core/render'
import { badge, escapeBadgeText, escapeHtml } from '~/core/render/helpers'
import { renderSnake } from '~/core/render/snake'
import { renderStats } from '~/core/render/stats'
import { README_TEMPLATES } from '~/core/templates'
import { TEMPLATE_SLUGS } from '../site.config'

describe('templates integrity', () => {
  it('keeps TEMPLATE_SLUGS in sync with README_TEMPLATES', () => {
    expect(README_TEMPLATES.map(template => template.slug)).toEqual([...TEMPLATE_SLUGS])
  })

  it('validates and renders every template cleanly', () => {
    for (const template of README_TEMPLATES) {
      const blocks = template.blocks()
      expect(parseBlocks(blocks), `template "${template.slug}" should pass parseBlocks`).toEqual(blocks)
      expect(renderReadme(blocks).trim().length).toBeGreaterThan(0)
    }
  })
})

describe('render helpers and blocks', () => {
  it('escapes HTML attributes and shields.io path tokens', () => {
    expect(escapeHtml('A "quoted" <tag> & more')).toBe('A &quot;quoted&quot; &lt;tag&gt; &amp; more')
    expect(escapeBadgeText('full-stack_dev ops')).toBe('full--stack__dev%20ops')
  })

  it('builds shields.io badges with proper escaping and social logoColor handling', () => {
    const standard = badge({
      label: 'Build-Status',
      message: 'All Good',
      color: '#C5F74F',
      style: 'for-the-badge',
      logo: 'github',
      href: 'https://example.com/?a=1&b=2'
    })
    expect(standard).toContain('Build--Status-All%20Good-C5F74F')
    expect(standard).toContain('logoColor=white')
    expect(standard).toContain('href="https://example.com/?a=1&amp;b=2"')

    const social = badge({
      label: '',
      message: 'Follow',
      color: '181717',
      style: 'social',
      logo: 'github'
    })
    expect(social).not.toContain('logoColor=white')
  })

  it('renders contribution snake with dark/light picture markup and guards empty usernames', () => {
    expect(renderSnake({ username: '   ', branch: 'output', darkVariant: true, align: 'center' })).toBe('')

    const darkOutput = renderSnake({ username: 'octocat', branch: 'output', darkVariant: true, align: 'center' })
    expect(darkOutput).toContain('<picture>')
    expect(darkOutput).toContain('prefers-color-scheme: dark')
    expect(darkOutput).toContain('github-snake-dark.svg')

    const lightOnly = renderSnake({ username: 'octocat', branch: 'main', darkVariant: false, align: 'left' })
    expect(lightOnly).not.toContain('<picture>')
    expect(lightOnly).toContain('/octocat/octocat/main/github-snake.svg')
  })

  it('renders stats cards with layout-appropriate side-by-side heights', () => {
    const stats = createBlock('stats')
    expect(renderStats(stats.props)).toBe('')

    stats.props.username = 'octocat'
    stats.props.sideBySide = true
    stats.props.langLayout = 'compact'
    expect(renderStats(stats.props)).toContain('height="165"')

    stats.props.langLayout = 'donut'
    expect(renderStats(stats.props)).toContain('height="200"')
  })
})

describe('GitHub prefill and document sync', () => {
  it('normalizes handles and GitHub profile URLs', () => {
    expect(normalizeGitHubUsername('  @octocat  ')).toBe('octocat')
    expect(normalizeGitHubUsername('https://github.com/RithyBondeth/Reahu-Generator')).toBe('RithyBondeth')
    expect(normalizeGitHubUsername('')).toBe('')
  })

  it('infers ordered skillicons slugs from repository languages', () => {
    const icons = inferTechIcons(['TypeScript', 'Vue', 'TypeScript', 'Python', 'UnknownLang', null])
    expect(icons).toEqual(['ts', 'vue', 'python'])
  })

  it('syncs a username across every compatible block without mutating the input', () => {
    const blocks = [
      createBlock('header'),
      createBlock('stats'),
      createBlock('activity'),
      createBlock('trophies'),
      createBlock('repos'),
      createBlock('snake')
    ]

    const updated = applyUsernameToBlocks(blocks, '@octocat')
    for (const block of updated) {
      expect('username' in block.props && block.props.username).toBe('octocat')
    }
    expect(blocks[0]!.type === 'header' && blocks[0]!.props.username).toBe('')
  })

  it('syncs card themes across stats, repos, quote, activity, and trophies', () => {
    const blocks = [
      createBlock('stats'),
      createBlock('repos'),
      createBlock('quote'),
      createBlock('activity'),
      createBlock('trophies')
    ]

    const updated = applyThemeToBlocks(blocks, 'tokyonight')
    expect(updated[0]!.type === 'stats' && updated[0]!.props.theme).toBe('tokyonight')
    expect(updated[1]!.type === 'repos' && updated[1]!.props.theme).toBe('tokyonight')
    expect(updated[2]!.type === 'quote' && updated[2]!.props.theme).toBe('tokyonight')
    expect(updated[3]!.type === 'activity' && updated[3]!.props.theme).toBe('tokyo-night')
    expect(updated[4]!.type === 'trophies' && updated[4]!.props.theme).toBe('tokyonight')
  })

  it('hydrates starter blocks from a GitHub profile and repositories', () => {
    const blocks = [
      ...starterBlocks(),
      createBlock('repos')
    ]

    const updated = applyGitHubProfileToBlocks(
      blocks,
      {
        login: 'octocat',
        name: 'The Octocat',
        bio: 'Building open-source developer tools.',
        blog: 'https://octocat.dev',
        twitter_username: 'octocat'
      },
      [
        { name: 'octocat', fork: false, stargazers_count: 999, language: 'Markdown' },
        { name: 'forked-repo', fork: true, stargazers_count: 500, language: 'Rust' },
        { name: 'alpha', fork: false, stargazers_count: 120, language: 'TypeScript' },
        { name: 'beta', fork: false, stargazers_count: 45, language: 'Vue' }
      ]
    )

    const header = updated.find(b => b.type === 'header')
    const about = updated.find(b => b.type === 'about')
    const tech = updated.find(b => b.type === 'techStack')
    const repos = updated.find(b => b.type === 'repos')
    const socials = updated.find(b => b.type === 'socials')

    expect(header?.props.name).toBe('The Octocat')
    expect(header?.props.username).toBe('octocat')
    expect(about?.props.intro).toBe('Building open-source developer tools.')
    expect(tech?.props.icons).toContain('ts')
    expect(tech?.props.icons).toContain('vue')
    expect(repos?.props.repos).toEqual(['alpha', 'beta'])
    expect(socials?.props.links).toEqual(
      expect.arrayContaining([
        { platform: 'github', value: 'octocat' },
        { platform: 'x', value: 'octocat' },
        { platform: 'website', value: 'https://octocat.dev' }
      ])
    )
    expect(extractDocumentUsername(updated)).toBe('octocat')
  })

  it('extracts a username from socials when no graph block sets one', () => {
    const socials = createBlock('socials')
    socials.props.links = [{ platform: 'github', value: 'https://github.com/RithyBondeth' }]

    expect(extractDocumentUsername([socials])).toBe('RithyBondeth')
    expect(extractDocumentUsername(starterBlocks())).toBe('')
  })
})

describe('JSON draft export and import', () => {
  it('round-trips a document through versioned JSON and bare arrays', () => {
    const blocks = starterBlocks()
    const serialized = serializeBlocksJson(blocks)

    expect(parseBlocksJson(serialized)).toEqual(blocks)
    expect(parseBlocksJson(JSON.stringify(blocks))).toEqual(blocks)
  })

  it('rejects malformed or invalid JSON drafts', () => {
    expect(parseBlocksJson('')).toBeNull()
    expect(parseBlocksJson('{not valid json')).toBeNull()
    expect(parseBlocksJson(JSON.stringify({ version: 1, blocks: [{ id: 'x', type: 'unknown', props: {} }] }))).toBeNull()
  })
})
