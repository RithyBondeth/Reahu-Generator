import { cloneBlock, createBlock, starterBlocks } from '~/core/blocks'
import type { Block, BlockType } from '~/types'

/**
 * The block array and every operation that mutates it, plus undo/redo.
 *
 * Deliberately knows nothing about persistence, sharing, or rendering — those
 * compose on top in `useReadme`.
 */
export function useBlockCollection() {
  const blocks = ref<Block[]>(starterBlocks())
  /**
   * ID of the most recently added or duplicated block, so its `BlockCard` can
   * open and scroll into view immediately without an extra click.
   */
  const lastAddedId = ref<string | null>(null)

  // `deep` is required: editors mutate `block.props` in place rather than
  // replacing whole blocks, and a shallow watcher would miss every edit.
  const { undo, redo, canUndo, canRedo, clear: clearHistory } = useRefHistory(blocks, {
    deep: true,
    capacity: 100
  })

  function add(type: BlockType) {
    const block = createBlock(type)
    blocks.value.push(block)
    lastAddedId.value = block.id
    return block
  }

  function remove(id: string) {
    blocks.value = blocks.value.filter(block => block.id !== id)
  }

  function duplicate(id: string) {
    const index = blocks.value.findIndex(block => block.id === id)
    if (index === -1) return

    const copy = cloneBlock(blocks.value[index]!)
    blocks.value.splice(index + 1, 0, copy)
    lastAddedId.value = copy.id
  }

  function move(id: string, direction: -1 | 1) {
    const from = blocks.value.findIndex(block => block.id === id)
    const to = from + direction
    if (from === -1 || to < 0 || to >= blocks.value.length) return

    const [block] = blocks.value.splice(from, 1)
    blocks.value.splice(to, 0, block!)
  }

  function reset() {
    blocks.value = starterBlocks()
    lastAddedId.value = null
  }

  /** Updates the whole document as a single undoable history step. */
  function updateAll(nextBlocks: Block[]) {
    blocks.value = JSON.parse(JSON.stringify(nextBlocks)) as Block[]
  }

  function replace(nextBlocks: Block[]) {
    // Template factories already mint fresh IDs. The JSON round-trip removes
    // reactive proxies when this is called with a document from elsewhere.
    blocks.value = JSON.parse(JSON.stringify(nextBlocks)) as Block[]
    lastAddedId.value = null
    clearHistory()
  }

  return {
    blocks,
    lastAddedId,
    add,
    remove,
    duplicate,
    move,
    reset,
    updateAll,
    replace,
    undo,
    redo,
    canUndo,
    canRedo,
    clearHistory
  }
}
