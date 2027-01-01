<script setup lang="ts">
import AppTile from './AppTile.vue'
import { computed, watch } from 'vue'
import { copyText, downloadText } from '../../features/sources/download'
import { generateSources, getOutputFilename } from '../../features/sources/generate'
import { createTar } from '../../features/sources/tar'
import {
  generateInstallScript,
  generatePackageInstallCommand,
  generateRepositoryArtifacts,
  generateUpgradeCommands,
} from '../../features/vendors/generate'
import { formatPlural } from '../../i18n/format'
import type { SupportedLocale } from '../../i18n/locales'
import { interfaceEn } from '../../i18n/messages/interface'
import type { SiteCopy } from '../../site/locales'
import type { WorkbenchState } from '../state'
import { compareCodePoints, fill } from '../text'
import type { WorkbenchHydrationProduct } from '../types'

const props = defineProps<{
  copy: SiteCopy
  locale: SupportedLocale
  state: WorkbenchState
  products: readonly WorkbenchHydrationProduct[]
}>()

const emit = defineEmits<{
  feedback: [feedback: { kind: 'success' | 'error', message: string } | null]
  remove: [id: string]
  go: [page: string]
}>()

const chosen = computed(() => props.products
  .filter(product => props.state.repositories.includes(product.id))
  .sort((left, right) => compareCodePoints(left.name, right.name)))

interface PanelFile {
  readonly name: string
  readonly content: string
  readonly mediaType: string
  readonly notes: readonly string[]
}

const ui = computed(() => props.copy.ui)

// Generated risk notes are English catalog texts; map them back to their key to show the localized text.
const warningKeyByEnglishText = new Map<string, string>(Object.entries(interfaceEn.warnings).map(([key, text]) => [text, key]))
const localizeNote = (note: string): string => {
  const key = warningKeyByEnglishText.get(note)
  return key === undefined ? note : (ui.value.warnings as Readonly<Record<string, string>>)[key] ?? note
}

const vendorConfig = computed(() => ({
  release: props.state.release,
  architecture: props.state.architecture,
  productIds: [...props.state.repositories],
}))

const debianFilename = computed(() => getOutputFilename(props.state.format))

const generated = computed<{ files: PanelFile[], packages: string } | { error: string }>(() => {
  try {
    const files: PanelFile[] = [{
      name: debianFilename.value,
      content: generateSources({
        release: props.state.release,
        format: props.state.format,
        includeSource: props.state.includeSource,
        includeSecurity: props.state.includeSecurity,
        includeUpdates: props.state.includeUpdates,
        includeBackports: props.state.includeBackports,
        components: props.state.components,
      }),
      mediaType: 'text/plain',
      notes: [],
    }]
    if (props.state.repositories.length === 0) return { files, packages: '' }
    const artifacts = generateRepositoryArtifacts(vendorConfig.value)
    // Packages are installed by the separate apt-get step after the new sources were reviewed.
    const script = generateInstallScript(vendorConfig.value, artifacts, { includePackageInstallation: false })
    for (const artifact of [...artifacts, script]) {
      files.push({
        name: artifact.filename,
        content: artifact.content,
        mediaType: artifact.mediaType,
        notes: (artifact.riskNotes ?? []).map(localizeNote),
      })
    }
    return { files, packages: generatePackageInstallCommand(vendorConfig.value).trimEnd() }
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) }
  }
})

const files = computed(() => 'files' in generated.value ? generated.value.files : [])
const hasVendorFiles = computed(() => files.value.length > 1)

const highlight = (file: PanelFile): { key: string, rest: string }[] => {
  const structured = file.name.endsWith('.sources') || file.name.endsWith('.pref')
  return file.content.replace(/\n$/u, '').split('\n').map((line) => {
    const match = structured ? /^([A-Za-z-]+:)(.*)$/u.exec(line) : null
    return match ? { key: match[1]!, rest: match[2]! } : { key: '', rest: line }
  })
}

const directory = (name: string): string | null => /\.(?:sources|list)$/u.test(name)
  ? '/etc/apt/sources.list.d'
  : name.endsWith('.pref') ? '/etc/apt/preferences.d' : null

const installSteps = computed(() => {
  const packages = 'files' in generated.value ? generated.value.packages : ''
  return [
    { title: props.copy.install.debian, description: '', file: debianFilename.value, command: `sudo install -m 0644 ${debianFilename.value} /etc/apt/sources.list.d/` },
    ...(hasVendorFiles.value
      ? [{ title: props.copy.install.vendor, description: ui.value.install.setupDescription, file: 'install-vendor-repositories.sh', command: 'sudo bash install-vendor-repositories.sh' }]
      : []),
    {
      title: props.copy.install.packages,
      description: packages ? ui.value.install.packagesDescription : '',
      file: '',
      command: ['sudo apt-get update', ...(packages ? [`sudo ${packages}`] : [])].join('\n'),
    },
  ]
})

const upgradeSteps = computed(() => {
  if (!hasVendorFiles.value) return []
  const commands = generateUpgradeCommands(vendorConfig.value)
  return (['disable', 'enable', 'remove'] as const).map(id => ({ id, title: props.copy.upgrade[id], command: commands[id] }))
})

// Feedback describes content that was copied or downloaded; once the files change it is no longer true.
watch(files, () => emit('feedback', null))

// Risk notes belong next to the sudo commands, whether or not a file is expanded.
const riskNotes = computed(() => [...new Set(files.value.flatMap(file => file.notes))])

const copyContent = async (content: string): Promise<void> => {
  try {
    await copyText(content)
    emit('feedback', { kind: 'success', message: props.copy.actions.copied })
  } catch {
    emit('feedback', { kind: 'error', message: props.copy.errors.copyFailed })
  }
}

const download = (filename: string, content: string | Uint8Array<ArrayBuffer>, mediaType: string): void => {
  try {
    downloadText(filename, content, undefined, mediaType)
    emit('feedback', { kind: 'success', message: props.copy.actions.downloaded })
  } catch {
    emit('feedback', { kind: 'error', message: props.copy.errors.downloadFailed })
  }
}

const downloadFile = (name: string): void => {
  const file = files.value.find(entry => entry.name === name)
  if (file) download(file.name, file.content, file.mediaType)
}

const downloadAll = (): void => download(
  `debgen-${props.state.release}-${props.state.architecture}.tar`,
  createTar(files.value.map(file => ({ name: file.name, content: file.content }))),
  'application/x-tar',
)
</script>

<template>
  <div>
    <section class="group selection" aria-labelledby="selection-title">
      <h2 id="selection-title">{{ copy.shell.selection }}</h2>
      <ul class="boxed">
        <li class="row">
          <span class="sym sym--system" aria-hidden="true" />
          <span class="row__title">Debian {{ state.release }}<small>{{ state.architecture }}</small></span>
          <button type="button" class="btn" @click="emit('go', 'system')">{{ copy.shell.change }}</button>
        </li>
        <li v-for="product in chosen" :key="product.id" class="row">
          <AppTile :id="product.id" :name="product.name" :category="product.category" />
          <span class="row__title">{{ product.name }}<small>{{ product.packages.join(' ') }}</small></span>
          <button type="button" class="btn flat" :data-remove="product.id" :aria-label="fill(copy.shell.remove, { product: product.name })" @click="emit('remove', product.id)"><span class="sym sym--close" aria-hidden="true" /></button>
        </li>
        <li v-if="chosen.length === 0" class="row">
          <span class="row__title">{{ copy.shell.noSoftware }}<small>{{ copy.shell.onlyDebian }}</small></span>
          <button type="button" class="btn" @click="emit('go', 'all')">{{ copy.shell.choose }}</button>
        </li>
      </ul>
    </section>

    <p v-if="'error' in generated" class="notice" role="alert">{{ generated.error }}</p>
    <template v-else>
      <section class="group install" aria-labelledby="install-title">
        <h2 id="install-title">{{ copy.sections.install }}</h2>
        <p class="desc">{{ ui.install.warning }}</p>
        <ul v-if="riskNotes.length" class="files__notes">
          <li v-for="note in riskNotes" :key="note" class="notice">{{ note }}</li>
        </ul>
        <ol class="boxed">
          <li v-for="(step, index) in installSteps" :key="step.title">
            <div class="row">
              <span class="step" aria-hidden="true">{{ index + 1 }}</span>
              <span class="row__title">{{ step.title }}<small v-if="step.description">{{ step.description }}</small></span>
              <button v-if="step.file" type="button" class="btn suggested" :data-download="step.file" :aria-label="`${copy.actions.download} ${step.file}`" @click="downloadFile(step.file)">{{ copy.actions.download }}</button>
            </div>
            <div class="command">
              <pre><code>{{ step.command }}</code></pre>
              <button type="button" class="btn flat" :aria-label="`${copy.actions.copy}: ${step.title}`" :title="copy.actions.copy" @click="copyContent(step.command)"><span class="sym sym--copy" aria-hidden="true" /></button>
            </div>
          </li>
        </ol>
        <p class="desc">{{ copy.trust.review }}</p>
      </section>

      <section v-if="upgradeSteps.length" class="group install" aria-labelledby="upgrade-title">
        <h2 id="upgrade-title">{{ copy.upgrade.title }}</h2>
        <p class="desc">{{ copy.upgrade.description }}</p>
        <ul class="boxed">
          <li v-for="step in upgradeSteps" :key="step.id" :data-upgrade="step.id">
            <details>
              <summary class="row"><span class="row__title">{{ step.title }}</span><span class="sym sym--down" aria-hidden="true" /></summary>
              <div class="command">
                <pre><code>{{ step.command }}</code></pre>
                <button type="button" class="btn flat" :aria-label="`${copy.actions.copy}: ${step.title}`" :title="copy.actions.copy" @click="copyContent(step.command)"><span class="sym sym--copy" aria-hidden="true" /></button>
              </div>
            </details>
          </li>
        </ul>
      </section>

      <section class="group files" aria-labelledby="files-title">
        <h2 id="files-title">{{ copy.sections.files }}</h2>
        <p class="desc">{{ formatPlural(locale, files.length, ui.counts.files) }}</p>
        <ul class="boxed">
          <li v-for="file in files" :key="file.name">
            <details :data-file="file.name">
              <summary class="row"><span class="row__title">{{ file.name }}<small v-if="directory(file.name)">{{ directory(file.name) }}</small></span><span class="sym sym--down" aria-hidden="true" /></summary>
              <pre class="files__code" tabindex="0" :aria-label="file.name"><code><template v-for="(line, index) in highlight(file)" :key="index"><span v-if="line.key" class="files__key">{{ line.key }}</span>{{ line.rest }}{{ '\n' }}</template></code></pre>
              <div class="files__actions">
                <button type="button" class="btn" data-action="copy" @click="copyContent(file.content)">{{ copy.actions.copy }}</button>
                <button type="button" class="btn" data-action="download" @click="downloadFile(file.name)">{{ copy.actions.download }}</button>
              </div>
            </details>
          </li>
        </ul>
        <button type="button" class="btn" data-action="download-all" @click="downloadAll">{{ copy.files.downloadAll }}</button>
      </section>
    </template>
  </div>
</template>
