<script setup lang="ts">
import { extractDocumentUsername, normalizeGitHubUsername } from '~/core/document'

/**
 * Last-mile publishing guide for GitHub profile READMEs.
 *
 * Detects the username from the current document and generates deep links to
 * create the special `<username>/<username>` repository or edit its `README.md`
 * directly on GitHub.
 */
const { blocks, markdown, download } = useReadme()
const toast = useToast()
const { copy, isSupported } = useClipboard()

const open = ref(false)
const username = ref('')

watch(open, (isOpen) => {
  if (!isOpen) return
  const detected = extractDocumentUsername(blocks.value)
  if (detected) username.value = detected
})

const cleanUsername = computed(() => normalizeGitHubUsername(username.value))
const hasSnakeBlock = computed(() => blocks.value.some(block => block.type === 'snake'))

const createRepoUrl = computed(() =>
  cleanUsername.value
    ? `https://github.com/new?name=${encodeURIComponent(cleanUsername.value)}&readme=1`
    : 'https://github.com/new'
)

const editReadmeUrl = computed(() =>
  cleanUsername.value
    ? `https://github.com/${encodeURIComponent(cleanUsername.value)}/${encodeURIComponent(cleanUsername.value)}/edit/main/README.md`
    : ''
)

async function copyMarkdown() {
  try {
    if (!toValue(isSupported)) throw new Error('Clipboard unavailable')
    await copy(markdown.value)
    toast.add({
      title: 'Markdown copied',
      description: 'Paste it into your profile repository’s README.md.',
      icon: 'i-lucide-check',
      color: 'success'
    })
  } catch {
    toast.add({
      title: 'Could not copy',
      description: 'Use Download README.md instead.',
      icon: 'i-lucide-triangle-alert',
      color: 'error'
    })
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="Publish to GitHub"
    description="Your profile README lives in a public repository with the exact same name as your GitHub username."
    :ui="{ content: 'max-w-lg' }"
  >
    <UButton
      icon="i-lucide-rocket"
      label="Publish"
      color="neutral"
      variant="ghost"
      size="xs"
    />

    <template #body>
      <div class="space-y-5">
        <UFormField
          label="Your GitHub username"
          hint="Personalizes the links below"
          size="sm"
        >
          <UInput
            v-model="username"
            icon="i-simple-icons-github"
            placeholder="octocat"
            class="w-full"
          />
        </UFormField>

        <ol class="space-y-4 text-sm">
          <li class="flex gap-3">
            <span class="flex size-5 shrink-0 items-center justify-center border border-default font-mono text-xs text-muted">1</span>
            <div class="min-w-0 flex-1 space-y-2">
              <p class="font-medium">
                Take your Markdown
              </p>
              <div class="flex flex-wrap gap-2">
                <UButton
                  icon="i-lucide-clipboard"
                  label="Copy Markdown"
                  size="xs"
                  @click="copyMarkdown"
                />
                <UButton
                  icon="i-lucide-download"
                  label="Download README.md"
                  color="neutral"
                  variant="outline"
                  size="xs"
                  @click="download()"
                />
              </div>
            </div>
          </li>

          <li class="flex gap-3">
            <span class="flex size-5 shrink-0 items-center justify-center border border-default font-mono text-xs text-muted">2</span>
            <div class="min-w-0 flex-1 space-y-2">
              <p class="font-medium">
                Open your profile repository on GitHub
              </p>
              <p class="text-xs leading-5 text-dimmed">
                {{ cleanUsername ? `Create or edit ${cleanUsername}/${cleanUsername} as a public repo.` : 'Create a public repository named after your exact GitHub username.' }}
              </p>
              <div class="flex flex-wrap gap-2">
                <UButton
                  :to="createRepoUrl"
                  target="_blank"
                  icon="i-lucide-folder-plus"
                  trailing-icon="i-lucide-external-link"
                  :label="cleanUsername ? `Create ${cleanUsername}/${cleanUsername}` : 'Create profile repo'"
                  color="neutral"
                  variant="outline"
                  size="xs"
                />
                <UButton
                  v-if="editReadmeUrl"
                  :to="editReadmeUrl"
                  target="_blank"
                  icon="i-lucide-file-pen"
                  trailing-icon="i-lucide-external-link"
                  label="Edit existing README.md"
                  color="neutral"
                  variant="ghost"
                  size="xs"
                />
              </div>
            </div>
          </li>

          <li class="flex gap-3">
            <span class="flex size-5 shrink-0 items-center justify-center border border-default font-mono text-xs text-muted">3</span>
            <div class="min-w-0 flex-1">
              <p class="font-medium">
                Paste and commit to <code class="text-xs">main</code>
              </p>
              <p class="mt-1 text-xs leading-5 text-dimmed">
                GitHub renders <code class="text-default">README.md</code> on your profile page immediately after committing.
              </p>
            </div>
          </li>
        </ol>

        <div
          v-if="hasSnakeBlock"
          class="flex items-start gap-2.5 border border-default bg-elevated/50 p-3 text-xs leading-5 text-muted"
        >
          <UIcon
            name="i-lucide-worm"
            class="mt-0.5 size-4 shrink-0 text-primary"
          />
          <span>
            You have a <strong class="text-default">Contribution snake</strong> block. Remember to commit the GitHub Action workflow from that block’s editor so the snake SVG generates automatically.
          </span>
        </div>
      </div>
    </template>
  </UModal>
</template>
