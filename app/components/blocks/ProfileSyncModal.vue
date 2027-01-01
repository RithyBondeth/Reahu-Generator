<script setup lang="ts">
import { STATS_THEME_OPTIONS } from '~/config/stats-themes'
import { normalizeGitHubUsername } from '~/core/document'
import type { StatsTheme } from '~/types'

/**
 * Quick profile hydration and document-wide sync.
 *
 * Lets a user enter their GitHub username once to populate name, bio, social
 * links, top repos, tech stack, and every widget username — or harmonize the
 * card theme across stats, repos, activity, trophies, and quotes in one click.
 */
const { blocks, prefillFromGitHub, syncUsername, syncTheme, exportJson, importJson, undo } = useReadme()
const toast = useToast()

const open = ref(false)
const username = ref('')
const theme = ref<StatsTheme>('tokyonight')
const loading = ref(false)
const errorMessage = ref('')
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')

// Pre-populate the field with any username already typed into a block.
watch(open, (isOpen) => {
  if (!isOpen) return
  errorMessage.value = ''

  if (!username.value.trim()) {
    const existing = blocks.value.find(
      block => 'username' in block.props && typeof block.props.username === 'string' && block.props.username.trim()
    )
    if (existing && 'username' in existing.props) {
      username.value = existing.props.username
    }
  }
})

async function onPrefill() {
  const normalized = normalizeGitHubUsername(username.value)
  if (!normalized) {
    errorMessage.value = 'Enter a GitHub username or profile URL.'
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    const profile = await prefillFromGitHub(normalized)
    open.value = false
    toast.add({
      title: `Prefilled from @${profile.login}`,
      description: 'Updated your profile details, repos, tech stack, and widget usernames.',
      icon: 'i-simple-icons-github',
      color: 'success',
      actions: [{ label: 'Undo', color: 'neutral', variant: 'outline', onClick: () => undo() }]
    })
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Could not fetch GitHub profile.'
  } finally {
    loading.value = false
  }
}

function onSyncUsernameOnly() {
  const normalized = normalizeGitHubUsername(username.value)
  if (!normalized) {
    errorMessage.value = 'Enter a GitHub username or profile URL.'
    return
  }

  syncUsername(normalized)
  open.value = false
  toast.add({
    title: `Applied @${normalized} to all blocks`,
    description: 'Every stats, graph, repo, trophy, and snake block now uses this username.',
    icon: 'i-lucide-check',
    color: 'success',
    actions: [{ label: 'Undo', color: 'neutral', variant: 'outline', onClick: () => undo() }]
  })
}

function onSyncTheme() {
  syncTheme(theme.value)
  open.value = false
  toast.add({
    title: 'Synced card theme',
    description: `Applied “${theme.value}” across compatible graph and quote blocks.`,
    icon: 'i-lucide-palette',
    color: 'success',
    actions: [{ label: 'Undo', color: 'neutral', variant: 'outline', onClick: () => undo() }]
  })
}

function onExportJson() {
  const handle = normalizeGitHubUsername(username.value)
  exportJson(handle ? `${handle}.reahu.json` : 'profile.reahu.json')
  toast.add({
    title: 'Draft exported',
    description: 'Saved as a portable .reahu.json file.',
    icon: 'i-lucide-file-down',
    color: 'success'
  })
}

async function onImportFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  try {
    const text = await file.text()
    if (!importJson(text)) {
      toast.add({
        title: 'Invalid draft file',
        description: 'This JSON file does not match a valid Reahu document.',
        icon: 'i-lucide-triangle-alert',
        color: 'error'
      })
      return
    }

    open.value = false
    toast.add({
      title: 'Draft imported',
      description: `Loaded blocks from ${file.name}.`,
      icon: 'i-lucide-file-up',
      color: 'success',
      actions: [{ label: 'Undo', color: 'neutral', variant: 'outline', onClick: () => undo() }]
    })
  } catch {
    toast.add({
      title: 'Could not read file',
      description: 'Try selecting a valid .reahu.json file.',
      icon: 'i-lucide-triangle-alert',
      color: 'error'
    })
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="Prefill & sync"
    description="Populate blocks from a public GitHub profile, harmonize card themes, or back up your draft."
    :ui="{ content: 'max-w-lg' }"
  >
    <UTooltip text="Prefill from GitHub, sync theme, or backup JSON">
      <UButton
        icon="i-simple-icons-github"
        label="Prefill"
        color="neutral"
        variant="subtle"
        size="xs"
      />
    </UTooltip>

    <template #body>
      <div class="space-y-6">
        <form
          class="space-y-3"
          @submit.prevent="onPrefill"
        >
          <UFormField
            label="GitHub username"
            hint="Public API · no login"
            :error="errorMessage || undefined"
            size="sm"
          >
            <UInput
              v-model="username"
              icon="i-simple-icons-github"
              placeholder="octocat or https://github.com/octocat"
              autofocus
              class="w-full"
            />
          </UFormField>

          <div class="flex flex-wrap items-center gap-2">
            <UButton
              type="submit"
              icon="i-lucide-sparkles"
              label="Prefill from GitHub"
              size="sm"
              :loading="loading"
            />
            <UButton
              type="button"
              label="Apply username only"
              color="neutral"
              variant="outline"
              size="sm"
              :disabled="loading"
              @click="onSyncUsernameOnly"
            />
          </div>

          <p class="text-xs leading-5 text-dimmed">
            Fetches your public name, bio, social links, top repos, and primary languages directly in your browser.
          </p>
        </form>

        <div class="space-y-3 border-t border-default pt-5">
          <UFormField
            label="Sync card theme"
            hint="Stats, repos, activity, trophies, quote"
            size="sm"
          >
            <div class="flex items-center gap-2">
              <USelectMenu
                v-model="theme"
                :items="STATS_THEME_OPTIONS"
                value-key="value"
                class="min-w-0 flex-1"
                placeholder="Pick a theme"
              />
              <UButton
                type="button"
                icon="i-lucide-palette"
                label="Apply"
                color="neutral"
                variant="outline"
                size="sm"
                @click="onSyncTheme"
              />
            </div>
          </UFormField>
        </div>

        <div class="space-y-2.5 border-t border-default pt-5">
          <p class="text-xs font-medium text-default">
            Backup &amp; restore draft
          </p>
          <div class="flex flex-wrap items-center gap-2">
            <UButton
              type="button"
              icon="i-lucide-file-down"
              label="Export .reahu.json"
              color="neutral"
              variant="outline"
              size="sm"
              @click="onExportJson"
            />
            <UButton
              type="button"
              icon="i-lucide-file-up"
              label="Import JSON"
              color="neutral"
              variant="outline"
              size="sm"
              @click="fileInput?.click()"
            />
            <input
              ref="fileInput"
              type="file"
              accept=".json,application/json"
              class="hidden"
              @change="onImportFile"
            >
          </div>
          <p class="text-xs leading-5 text-dimmed">
            Save your block configuration locally or keep multiple profile drafts in version control.
          </p>
        </div>
      </div>
    </template>
  </UModal>
</template>
