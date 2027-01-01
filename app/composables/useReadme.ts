import {
  applyGitHubProfileToBlocks,
  applyThemeToBlocks,
  applyUsernameToBlocks,
  buildShareUrl,
  downloadJson,
  downloadMarkdown,
  fetchGitHubProfile,
  parseBlocksJson,
  serializeBlocksJson
} from '~/core/document'
import { renderReadme } from '~/core/render'
import type { StatsTheme } from '~/types'

/**
 * Single source of truth for the builder.
 *
 * Shared across the page, block list, and preview via `createSharedComposable`,
 * so every consumer sees the same array without prop-drilling through the tree.
 *
 * This file is deliberately thin — it wires the pieces together and owns
 * nothing itself. State lives in `useBlockCollection`, persistence in
 * `useDocumentPersistence`, and rendering in `~/core/render`.
 */
export const useReadme = createSharedComposable(() => {
  const collection = useBlockCollection()
  const persistenceError = ref(false)
  const invalidShare = ref(false)

  if (import.meta.client) {
    useDocumentPersistence(
      collection.blocks,
      collection.clearHistory,
      available => persistenceError.value = !available,
      () => invalidShare.value = true
    )
  }

  const markdown = computed(() => renderReadme(collection.blocks.value))

  const shareUrl = () => buildShareUrl(collection.blocks.value)
  const download = (filename = 'README.md') => downloadMarkdown(filename, markdown.value)
  const exportJson = (filename = 'profile.reahu.json') =>
    downloadJson(filename, serializeBlocksJson(collection.blocks.value))

  function importJson(raw: string): boolean {
    const parsed = parseBlocksJson(raw)
    if (!parsed) return false
    collection.updateAll(parsed)
    return true
  }

  function syncUsername(username: string) {
    collection.updateAll(applyUsernameToBlocks(collection.blocks.value, username))
  }

  function syncTheme(theme: StatsTheme) {
    collection.updateAll(applyThemeToBlocks(collection.blocks.value, theme))
  }

  async function prefillFromGitHub(username: string) {
    const { profile, repos } = await fetchGitHubProfile(username)
    collection.updateAll(applyGitHubProfileToBlocks(collection.blocks.value, profile, repos))
    return profile
  }

  return {
    ...collection,
    invalidShare,
    markdown,
    persistenceError,
    shareUrl,
    download,
    exportJson,
    importJson,
    syncUsername,
    syncTheme,
    prefillFromGitHub
  }
})
