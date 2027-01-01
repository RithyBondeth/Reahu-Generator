import type { Block } from '~/types'
import { parseBlocks } from './validation'

/**
 * Portable `.reahu.json` document export and import.
 *
 * Uses the same `parseBlocks` schema validator as URL share links and local
 * storage so hand-edited or older files fail safely instead of corrupting state.
 */
interface ReahuDocumentFile {
  version: 1
  blocks: Block[]
}

export function serializeBlocksJson(blocks: Block[]): string {
  const payload: ReahuDocumentFile = {
    version: 1,
    blocks
  }
  return `${JSON.stringify(payload, null, 2)}\n`
}

export function parseBlocksJson(raw: string): Block[] | null {
  if (!raw.trim()) return null

  try {
    const parsed: unknown = JSON.parse(raw)
    if (Array.isArray(parsed)) return parseBlocks(parsed)

    if (typeof parsed === 'object' && parsed !== null && 'blocks' in parsed) {
      return parseBlocks((parsed as { blocks: unknown }).blocks)
    }

    return null
  } catch {
    return null
  }
}
