<script setup lang="ts">
import DOMPurify from 'dompurify'
import MarkdownIt from 'markdown-it'

const props = defineProps<{
  source: string
  theme: 'light' | 'dark'
}>()

// `html: true` is required — centering, banners, and side-by-side stat cards all
// depend on the raw-HTML subset GitHub permits inside Markdown.
const md = new MarkdownIt({ html: true, linkify: true })

/**
 * Allowing raw HTML means user-authored markup reaches `v-html`, so it goes
 * through DOMPurify first. This matters more than it looks: share links carry a
 * whole document in the URL fragment, so this content is not always the
 * viewer's own.
 */
const html = computed(() => {
  const rendered = md.render(props.source)

  // Server-rendered template previews only contain Markdown produced by our
  // typed renderers. Shared and edited documents are sanitized in the browser.
  if (import.meta.server) return rendered

  return DOMPurify.sanitize(rendered, {
    ADD_TAGS: ['picture', 'source'],
    ADD_ATTR: ['align', 'width', 'height', 'srcset', 'media', 'target']
  })
})
const brokenImages = ref(new Set<string>())
const noticeDismissed = ref(false)

// Reset the failure counter whenever the rendered source changes.
watch(() => props.source, () => {
  brokenImages.value = new Set()
  noticeDismissed.value = false
})

function onImageError(event: Event) {
  const target = event.target
  if (!(target instanceof HTMLImageElement) || !target.src) return
  brokenImages.value = new Set(brokenImages.value).add(target.src)
}
</script>

<template>
  <div>
    <div
      v-if="brokenImages.size > 0 && !noticeDismissed"
      role="status"
      class="flex items-center justify-between gap-3 border-b border-default bg-elevated/60 px-4 py-2 text-xs text-muted"
    >
      <span class="flex items-center gap-2">
        <UIcon
          name="i-lucide-image-off"
          class="size-3.5 shrink-0 text-warning"
        />
        {{ brokenImages.size === 1 ? '1 external widget image' : `${brokenImages.size} external widget images` }} failed to load — upstream host may be rate-limited or require a valid username.
      </span>
      <UButton
        icon="i-lucide-x"
        color="neutral"
        variant="ghost"
        size="xs"
        aria-label="Dismiss image warning"
        @click="noticeDismissed = true"
      />
    </div>

    <!-- `html` is DOMPurify-sanitized above. vue/no-v-html is switched off for
         this file only — see eslint.config.mjs. -->
    <div
      class="readme-body"
      :class="theme === 'dark' ? 'readme-dark' : 'readme-light'"
      @error.capture="onImageError"
      v-html="html"
    />
  </div>
</template>
