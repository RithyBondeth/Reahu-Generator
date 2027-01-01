<script setup lang="ts">
import { getReadmeTemplate } from '~/core/templates'

useSeoMeta({
  title: 'Builder',
  description: 'Compose your GitHub profile README from drag-and-drop blocks.',
  robots: 'noindex, nofollow'
})

const route = useRoute()
const router = useRouter()
const toast = useToast()
const { blocks, undo, redo, replace, persistenceError, invalidShare } = useReadme()

const mobilePane = ref<'edit' | 'preview'>('edit')

watch(persistenceError, (failed) => {
  if (!failed) return

  toast.add({
    title: 'Draft not saved',
    description: 'Browser storage is unavailable. Download your README before leaving this page.',
    icon: 'i-lucide-hard-drive',
    color: 'error'
  })
})

onMounted(async () => {
  if (invalidShare.value) {
    toast.add({
      title: 'Share link could not be opened',
      description: 'The link is invalid, incomplete, or from an unsupported version.',
      icon: 'i-lucide-link-2-off',
      color: 'error'
    })
  }

  const slug = typeof route.query.template === 'string' ? route.query.template : ''
  const template = getReadmeTemplate(slug)
  if (!template) return

  replace(template.blocks())
  toast.add({
    title: `${template.name} loaded`,
    description: 'Every section is ready for you to edit.',
    icon: 'i-lucide-layout-template',
    color: 'primary'
  })

  // Remove the instruction after applying it, so refreshing later preserves
  // the user's edits instead of restoring the original template.
  await router.replace({ path: '/build' })
})

// Registered at the page level so the shortcuts are scoped to the builder.
defineShortcuts({
  meta_z: () => undo(),
  meta_shift_z: () => redo(),
  ctrl_y: () => redo()
})
</script>

<template>
  <div class="builder-page min-h-[calc(100vh-3.5rem)]">
    <UContainer class="max-w-[96rem] py-6 sm:py-8">
      <div class="builder-masthead">
        <div>
          <div
            class="eyebrow flex items-center gap-2"
            :class="persistenceError ? 'text-error' : 'text-muted'"
          >
            <span
              v-if="!persistenceError"
              class="status-dot"
              aria-hidden="true"
            />
            <UIcon
              v-else
              name="i-lucide-triangle-alert"
              class="size-3.5"
            />
            {{ persistenceError ? 'Draft not saved' : 'Saved locally' }}
          </div>
          <h1 class="display mt-3 text-3xl sm:text-5xl">
            Compose your profile.
          </h1>
          <p class="mt-3 max-w-xl text-sm leading-6 text-muted">
            Arrange the story on the left. Review exactly what GitHub will render on the right.
          </p>
        </div>
        <div class="builder-shortcuts">
          <span><kbd>⌘ K</kbd> add block</span>
          <span><kbd>⌘ Z</kbd> undo</span>
          <span><kbd>drag</kbd> reorder</span>
        </div>
      </div>

      <div
        class="sticky top-14 z-30 mb-3 grid grid-cols-2 border border-default bg-default p-1 lg:hidden"
        role="tablist"
        aria-label="Builder view"
      >
        <button
          type="button"
          role="tab"
          :aria-selected="mobilePane === 'edit'"
          class="flex items-center justify-center gap-2 py-2 text-xs font-medium transition"
          :class="mobilePane === 'edit' ? 'bg-elevated text-default' : 'text-dimmed hover:text-default'"
          @click="mobilePane = 'edit'"
        >
          <UIcon
            name="i-lucide-sliders-horizontal"
            class="size-3.5"
          />
          Edit
          <UBadge
            :label="String(blocks.length)"
            color="neutral"
            variant="subtle"
            size="sm"
          />
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="mobilePane === 'preview'"
          class="flex items-center justify-center gap-2 py-2 text-xs font-medium transition"
          :class="mobilePane === 'preview' ? 'bg-elevated text-default' : 'text-dimmed hover:text-default'"
          @click="mobilePane = 'preview'"
        >
          <UIcon
            name="i-lucide-eye"
            class="size-3.5"
          />
          Preview
        </button>
      </div>

      <div class="builder-workspace">
        <aside
          class="builder-sidebar"
          :class="mobilePane === 'edit' ? 'block' : 'hidden lg:block'"
        >
          <BlockList />
        </aside>
        <main
          class="builder-canvas"
          :class="mobilePane === 'preview' ? 'block' : 'hidden lg:block'"
        >
          <ReadmePanel />
        </main>
      </div>
    </UContainer>
  </div>
</template>
