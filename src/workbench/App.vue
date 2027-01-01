<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { version } from '../../package.json'
import type { ReleaseCodename, SourceFormat } from '../features/sources/model'
import type { SystemArchitecture } from '../features/vendors/model'
import { readStoredLocale, resolveLocale, LOCALE_STORAGE_KEY, writeStoredLocale, type SupportedLocale } from '../i18n/locales'
import { sitePath } from '../site/routes'
import AppDialogs, { type Theme } from './components/AppDialogs.vue'
import ComboRow from './components/ComboRow.vue'
import FilterBar from './components/FilterBar.vue'
import FilesPanel from './components/FilesPanel.vue'
import SoftwarePicker from './components/SoftwarePicker.vue'
import { activeFilters, NO_FILTERS, type Filters } from './filters'
import { placePopover } from './popover'
import { reduceWorkbenchState, type WorkbenchAction, type WorkbenchState } from './state'
import { camelKey, categoryGroups, fill } from './text'
import type { WorkbenchHydrationPayload } from './types'

const props = defineProps<{
  initialState: WorkbenchHydrationPayload
}>()

const copy = computed(() => props.initialState.copy)
const ui = computed(() => props.initialState.copy.ui)

const ARCHITECTURES: readonly SystemArchitecture[] = ['amd64', 'arm64', 'armhf', 'i386']

const RELEASE_STATUS_KEYS: Readonly<Record<string, keyof WorkbenchHydrationPayload['copy']['ui']['controls']['releaseStatus']>> = {
  'stable': 'stable',
  'oldstable / LTS': 'oldstableLts',
  'oldoldstable / EOL': 'oldoldstableEol',
  'testing': 'testing',
  'unstable': 'unstable',
}

const state = ref<WorkbenchState>({
  ...props.initialState.state,
  components: [...props.initialState.state.components],
  repositories: [...props.initialState.state.repositories],
})

const currentRelease = computed(() => props.initialState.manifest.releases.find(
  release => release.codename === state.value.release,
) ?? props.initialState.manifest.releases[0]!)

const heroParts = computed(() => copy.value.hero.title.split('{release}'))

const statusLabel = (status: string): string => {
  const key = RELEASE_STATUS_KEYS[status]
  return key ? ui.value.controls.releaseStatus[key] : status
}

const availabilityNote = computed(() => {
  const { availability } = ui.value.controls
  const release = currentRelease.value
  if (release.codename === 'bullseye') return availability.bullseye
  if (release.codename === 'bookworm') return availability.bookworm
  if (!release.capabilities.security) return fill(availability.baseOnly, { release: release.codename })
  return null
})

// Debian 13 kept i386 only as a multiarch architecture.
const showI386Note = computed(() => state.value.architecture === 'i386' && !['bookworm', 'bullseye'].includes(currentRelease.value.codename))

const componentLabel = (component: string): string => {
  const options = ui.value.controls.options as Readonly<Record<string, string>>
  return options[camelKey(component)] ?? component
}

const removalNotice = ref<string | null>(null)

const dispatch = (action: WorkbenchAction): void => {
  const result = reduceWorkbenchState(state.value, action)
  state.value = {
    ...result.state,
    components: [...result.state.components],
    repositories: [...result.state.repositories],
  }
  // Each system change replaces the notice so it never describes an older release or architecture.
  if (action.type !== 'set-system') return
  const removed = new Set(result.removed.map(removal => removal.id))
  const names = props.initialState.manifest.products.filter(product => removed.has(product.id)).map(product => product.name)
  removalNotice.value = names.length === 0
    ? null
    : fill(names.length === 1 ? ui.value.selection.incompatibleRemoved : ui.value.selection.incompatibleRemovedMany, { products: names.join(', ') })
}

const checkedOf = (event: Event): boolean => (event.currentTarget as unknown as { checked: boolean }).checked

const setSystem = (changes: { release?: ReleaseCodename, architecture?: SystemArchitecture, format?: SourceFormat }): void => dispatch({
  type: 'set-system',
  release: changes.release ?? state.value.release,
  architecture: changes.architecture ?? state.value.architecture,
  format: changes.format ?? state.value.format,
})

const setOfficialSources = (changes: Partial<Pick<WorkbenchState, 'includeSource' | 'includeSecurity' | 'includeUpdates' | 'includeBackports' | 'components'>>): void => dispatch({
  type: 'set-official-sources',
  includeSource: changes.includeSource ?? state.value.includeSource,
  includeSecurity: changes.includeSecurity ?? state.value.includeSecurity,
  includeUpdates: changes.includeUpdates ?? state.value.includeUpdates,
  includeBackports: changes.includeBackports ?? state.value.includeBackports,
  components: changes.components ?? state.value.components,
})

const setComponent = (component: string, event: Event): void => setOfficialSources({
  components: checkedOf(event)
    ? [...state.value.components, component]
    : state.value.components.filter(value => value !== component),
})

const toggleRepository = (id: string, checked: boolean): void => {
  removalNotice.value = null
  dispatch({
    type: 'set-repositories',
    repositories: checked
      ? [...state.value.repositories, id]
      : state.value.repositories.filter(repository => repository !== id),
  })
}


const shell = computed(() => copy.value.shell)
const COMPONENT_HINTS: Readonly<Record<string, keyof WorkbenchHydrationPayload['copy']['shell']>> = {
  'main': 'mainHint', 'contrib': 'contribHint', 'non-free': 'nonFreeHint', 'non-free-firmware': 'firmwareHint',
}
const SUITES = [
  { value: 'security', key: 'includeSecurity' },
  { value: 'updates', key: 'includeUpdates' },
  { value: 'backports', key: 'includeBackports' },
] as const

const categories = computed(() => categoryGroups(props.initialState.manifest.products, ui.value.categories, props.initialState.locale))
const PAGES = ['system', 'all', 'selected'] as const
const pageOrder = computed(() => [...PAGES, ...categories.value.map(group => group.category)])

const page = ref('system')
const query = ref('')
const searchOpen = ref(false)
const sidebarOpen = ref(false)
const view = computed(() => query.value.trim() ? 'search' : page.value)
const isSoftware = computed(() => view.value !== 'system' && view.value !== 'review')

// The "selected" page always lists the whole selection, so filters do not apply there.
const canFilter = computed(() => isSoftware.value && view.value !== 'selected')
const filters = ref<Filters>(NO_FILTERS)
const filtersOpen = ref(false)

const title = computed(() => {
  if (view.value === 'search') return ui.value.vendor.searchLabel
  const fixed: Record<string, string> = { system: shell.value.system, all: shell.value.all, selected: shell.value.selected, review: shell.value.review }
  return fixed[view.value] ?? categories.value.find(group => group.category === view.value)?.title ?? view.value
})

const picked = (category?: string): number => category === undefined
  ? state.value.repositories.length
  : categories.value.find(group => group.category === category)!.products.filter(product => state.value.repositories.includes(product.id)).length

const reviewLabel = computed(() => picked() ? `${shell.value.review} (${picked()})` : shell.value.review)

const element = (selector: string): HTMLElement | null => document.querySelector<HTMLElement>(selector)

const isNarrow = (): boolean => window.matchMedia?.('(max-width: 720px)').matches ?? false

const setSidebar = async (open: boolean): Promise<void> => {
  sidebarOpen.value = open && isNarrow()
  await nextTick()
  if (sidebarOpen.value || (open && !isNarrow())) element('.sidenav [aria-current], .sidenav a')?.focus()
  else element('.back')?.focus()
}

const closeSearch = (): void => {
  searchOpen.value = false
  query.value = ''
}

const openSearch = async (): Promise<void> => {
  searchOpen.value = true
  sidebarOpen.value = false
  await nextTick()
  element('#software-search')?.focus()
}

const go = async (next: string): Promise<void> => {
  const fromOverlay = sidebarOpen.value
  page.value = next
  closeSearch()
  sidebarOpen.value = false
  feedback.value = null
  await nextTick()
  element('#content')?.scrollTo?.(0, 0)
  if (fromOverlay) element('.back')?.focus()
}

const openDialog = (id: string): void => {
  element('#menu')?.hidePopover?.()
  if (!document.querySelector('dialog[open]')) (element(`#${id}`) as HTMLDialogElement).showModal()
}

const onQueryInput = (event: Event): void => {
  query.value = (event.currentTarget as unknown as { value: string }).value
}

// Toast for copy and download results.
const feedback = ref<{ kind: 'success' | 'error', message: string } | null>(null)

const theme = ref<Theme>('system')
// The root page has no locale of its own; every other page is the language it was opened in.
const isRoot = props.initialState.path === props.initialState.basePath
const language = ref<SupportedLocale | 'system'>(isRoot ? 'system' : props.initialState.locale)
const THEME_STORAGE_KEY = 'debgen.theme'

const storage = (): Storage | null => {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

const applyTheme = (next: Theme): void => {
  theme.value = next
  if (next === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = next
}

const setTheme = (next: Theme): void => {
  applyTheme(next)
  try {
    storage()?.setItem(THEME_STORAGE_KEY, next)
  } catch { /* blocked storage: the choice lasts for this visit */ }
}

const setLanguage = (next: SupportedLocale | 'system'): void => {
  language.value = next
  if (next !== 'system') {
    writeStoredLocale(storage(), next)
    return
  }
  try {
    storage()?.removeItem(LOCALE_STORAGE_KEY)
  } catch { /* nothing was stored */ }
}

const restorePreferences = (): void => {
  let stored: string | null = null
  try {
    stored = storage()?.getItem(THEME_STORAGE_KEY) ?? null
  } catch { /* blocked storage: follow the system */ }
  if (stored === 'light' || stored === 'dark') applyTheme(stored)
  if (!isRoot) return
  const locale = resolveLocale(readStoredLocale(storage()), navigator.languages)
  const chosen = readStoredLocale(storage())
  if (chosen !== null) language.value = locale
  if (locale !== props.initialState.locale) window.location.replace(`${props.initialState.basePath}${sitePath(locale).slice(1)}`)
}

const isTypingTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false
  if (target instanceof HTMLInputElement) return target.type !== 'checkbox' && target.type !== 'radio'
  return target.isContentEditable || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA'
}

const onKeydown = (event: KeyboardEvent): void => {
  if (document.querySelector('dialog[open]')) return
  const target = event.target instanceof Element ? event.target : null
  if (target?.closest('[popover]')) return
  // AltGr reports Ctrl+Alt on Windows and some layouts need it to type "/".
  const altGraph = event.getModifierState('AltGraph')
  const control = !altGraph && !event.altKey && (event.ctrlKey || event.metaKey)
  const alt = !altGraph && event.altKey && !event.ctrlKey && !event.metaKey
  const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
  let action: (() => unknown) | undefined

  if (control && event.key === 'f') action = openSearch
  else if (control && (event.key === '?' || event.key === '/')) action = () => openDialog('keys')
  else if (control && event.key === ',') action = () => openDialog('prefs')
  else if (control && event.key === 'Enter') action = () => go('review')
  else if (alt && ['1', '2', '3'].includes(event.key)) action = () => go(PAGES[Number(event.key) - 1]!)
  else if (alt && event.key === 'ArrowLeft') action = () => setSidebar(true)
  else if (alt && step) {
    const order = pageOrder.value
    action = () => go(order[(order.indexOf(page.value) + step + order.length) % order.length]!)
  } else if (step && !alt && !control && target?.matches('.switch')) {
    const switches = [...document.querySelectorAll<HTMLElement>('.switch:enabled')].filter(node => !node.closest('.is-off'))
    action = () => switches[switches.indexOf(target as HTMLElement) + step]?.focus()
  } else if (event.key === '/' && !control && !alt && !event.metaKey && !isTypingTarget(event.target)) action = openSearch
  else if (event.key === 'Escape' && sidebarOpen.value) action = () => setSidebar(false)
  else if (event.key === 'Escape' && searchOpen.value) {
    action = () => {
      closeSearch()
      element('.search-toggle')?.focus()
    }
  }

  if (!action) return
  event.preventDefault()
  void action()
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  restorePreferences()
})
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="split" :class="{ 'show-sidebar': sidebarOpen }">
    <div v-if="sidebarOpen" class="scrim" @click="setSidebar(false)" />

    <aside class="pane sidebar">
      <header class="headerbar">
        <span><img class="logo" alt="" :src="`${initialState.basePath}favicon.svg`"></span>
        <strong class="headerbar__title">DebGen</strong>
        <span><button type="button" class="btn flat" popovertarget="menu" :aria-label="shell.menu" :title="shell.menu"><span class="sym sym--menu" aria-hidden="true" /></button></span>
      </header>
      <nav class="sidenav scroll" :aria-label="shell.sections">
        <a v-for="id in PAGES" :key="id" :href="id === 'system' ? '#page-system' : '#page-software'" :data-page="id" :aria-current="page === id ? 'page' : undefined" @click.prevent="go(id)">
          <span class="sym" :class="`sym--${id}`" aria-hidden="true" />
          <span>{{ shell[id] }}</span>
          <span v-if="id === 'all'" class="count">{{ initialState.manifest.products.length }}</span>
          <span v-else-if="id === 'selected' && picked()" class="count">{{ picked() }}</span>
        </a>
        <h2>{{ shell.software }}</h2>
        <a v-for="group in categories" :key="group.category" href="#page-software" :data-page="group.category" :aria-current="page === group.category ? 'page' : undefined" @click.prevent="go(group.category)">
          <span class="sym" :class="`sym--${group.category}`" aria-hidden="true" />
          <span>{{ group.title }}</span>
          <span v-if="picked(group.category)" class="count">{{ picked(group.category) }}</span>
        </a>
        <hr>
        <a :href="`${initialState.basePath}api/`">
          <span class="sym sym--api" aria-hidden="true" />
          <span>API</span>
        </a>
        <a :href="`${initialState.basePath}software/`">
          <span class="sym sym--all" aria-hidden="true" />
          <span>{{ copy.shell.guides }}</span>
        </a>
      </nav>
      <footer>DebGen {{ version }}</footer>
    </aside>

    <main class="workbench pane" tabindex="-1" :inert="sidebarOpen">
      <header class="headerbar">
        <span><button type="button" class="btn flat back" :aria-label="shell.sidebar" :aria-expanded="sidebarOpen" @click="setSidebar(true)"><span class="sym sym--sidebar" aria-hidden="true" /></button></span>
        <p class="headerbar__title">{{ title }}</p>
        <span>
          <button type="button" class="btn flat search-toggle" :aria-label="ui.vendor.searchLabel" :title="`${ui.vendor.searchLabel} (Ctrl+F)`" :aria-pressed="searchOpen" @click="searchOpen ? closeSearch() : openSearch()"><span class="sym sym--search" aria-hidden="true" /></button>
          <button type="button" class="btn flat filter-toggle" :class="{ 'is-off': !canFilter, active: activeFilters(filters) }" :aria-label="ui.vendor.filters.title" :title="ui.vendor.filters.title" :aria-pressed="filtersOpen" @click="filtersOpen = !filtersOpen"><span class="sym sym--filter" aria-hidden="true" /></button>
          <button type="button" class="btn suggested review-button" :class="{ 'is-off': view === 'review' }" @click="go('review')">{{ reviewLabel }}</button>
        </span>
      </header>
      <div class="searchbar" :class="{ 'is-off': !searchOpen }">
        <label for="software-search" class="visually-hidden">{{ ui.vendor.searchLabel }}</label>
        <input id="software-search" type="search" name="q" :placeholder="ui.vendor.searchPlaceholder" autocomplete="off" :value="query" @input="onQueryInput">
      </div>

      <FilterBar
        :class="{ 'is-off': !canFilter || !filtersOpen }"
        :copy="copy"
        :locale="initialState.locale"
        :products="initialState.manifest.products"
        :filters="filters"
        @change="filters = $event"
      />

      <form id="setup" class="setup scroll" :action="initialState.path" method="get" autocomplete="off" @submit.prevent>
        <div id="content" class="clamp">
          <div class="notice-region" role="status" aria-live="polite">
            <p v-if="removalNotice" class="notice">{{ removalNotice }}</p>
          </div>

          <div id="page-system" class="system" :class="{ 'is-off': view !== 'system' }">
            <div class="hero">
              <h1>{{ heroParts[0] }}<span class="hero__release">{{ state.release }}</span>{{ heroParts.slice(1).join(state.release) }}</h1>
              <p>{{ copy.hero.lead }}</p>
            </div>

            <section class="group" aria-labelledby="system-title">
              <h2 id="system-title">{{ copy.sections.system }}</h2>
              <ul class="boxed">
                <ComboRow id="combo-release" :label="ui.controls.fields.release" :value="state.release">
                  <template #sub>{{ statusLabel(currentRelease.status) }} · <code>cat /etc/os-release</code></template>
                  <label v-for="release in initialState.manifest.releases" :key="release.codename" class="item">
                    <span>{{ release.codename }} <small>{{ statusLabel(release.status) }}</small></span>
                    <input type="radio" name="release" :value="release.codename" :checked="state.release === release.codename" @change="setSystem({ release: release.codename })">
                    <span class="sym sym--selected" aria-hidden="true" />
                  </label>
                </ComboRow>
                <ComboRow id="combo-architecture" :label="ui.controls.fields.architecture" :value="state.architecture">
                  <template #sub><code>dpkg --print-architecture</code></template>
                  <label v-for="architecture in ARCHITECTURES" :key="architecture" class="item">
                    <span>{{ ui.controls.architectures[architecture] }}</span>
                    <input type="radio" name="architecture" :value="architecture" :checked="state.architecture === architecture" @change="setSystem({ architecture })">
                    <span class="sym sym--selected" aria-hidden="true" />
                  </label>
                </ComboRow>
                <ComboRow v-if="currentRelease.formats.length > 1" id="combo-format" :label="ui.controls.fields.format" :value="ui.controls.formats[state.format]">
                  <label v-for="format in currentRelease.formats" :key="format" class="item">
                    <span>{{ ui.controls.formats[format] }}</span>
                    <input type="radio" name="format" :value="format" :checked="state.format === format" @change="setSystem({ format })">
                    <span class="sym sym--selected" aria-hidden="true" />
                  </label>
                </ComboRow>
              </ul>
            </section>
            <p v-if="showI386Note" class="hint">{{ ui.controls.availability.i386 }}</p>

            <fieldset class="group">
              <legend class="visually-hidden">{{ ui.controls.groups.repositoryComponents }}</legend>
              <h2 aria-hidden="true">{{ ui.controls.groups.repositoryComponents }}</h2>
              <ul class="boxed">
                <li v-for="component in currentRelease.components" :key="component">
                  <label class="row">
                    <span class="row__title">{{ componentLabel(component) }}<small>{{ shell[COMPONENT_HINTS[component]!] }}</small></span>
                    <input type="checkbox" role="switch" class="switch" name="component" :value="component" :checked="state.components.includes(component)" :disabled="component === 'main'" @change="setComponent(component, $event)">
                  </label>
                </li>
              </ul>
            </fieldset>

            <fieldset class="group">
              <legend class="visually-hidden">{{ ui.controls.groups.additionalSuites }}</legend>
              <h2 aria-hidden="true">{{ ui.controls.groups.additionalSuites }}</h2>
              <ul class="boxed">
                <li v-for="suite in SUITES" :key="suite.value">
                  <label class="row" :class="{ off: !currentRelease.capabilities[suite.value] }">
                    <span class="row__title">{{ ui.controls.options[suite.value] }}<small>{{ state.release }}-{{ suite.value }}</small></span>
                    <input type="checkbox" role="switch" class="switch" name="suite" :value="suite.value" :checked="state[suite.key]" :disabled="!currentRelease.capabilities[suite.value]" @change="setOfficialSources({ [suite.key]: checkedOf($event) })">
                  </label>
                </li>
                <li>
                  <label class="row">
                    <span class="row__title">{{ ui.controls.options.sourcePackages }}<small>deb-src</small></span>
                    <input type="checkbox" role="switch" class="switch" name="source" value="1" :checked="state.includeSource" @change="setOfficialSources({ includeSource: checkedOf($event) })">
                  </label>
                </li>
              </ul>
            </fieldset>
            <p v-if="availabilityNote" class="hint">{{ availabilityNote }}</p>
          </div>

          <SoftwarePicker
            id="page-software"
            :class="{ 'is-off': !isSoftware }"
            :copy="copy"
            :locale="initialState.locale"
            :products="initialState.manifest.products"
            :state="state"
            :view="view"
            :query="query"
            :filters="filters"
            @toggle="toggleRepository"
            @clear-filters="filters = NO_FILTERS"
          />
          <FilesPanel
            id="page-review"
            :class="{ 'is-off': view !== 'review' }"
            :copy="copy"
            :locale="initialState.locale"
            :state="state"
            :products="initialState.manifest.products"
            @feedback="feedback = $event"
            @remove="toggleRepository($event, false)"
            @go="go"
          />
        </div>
      </form>

      <p class="toast" :role="feedback?.kind === 'error' ? 'alert' : 'status'">{{ feedback?.message }}</p>
      <div class="bottombar" :class="{ 'is-off': view === 'review' }">
        <button type="button" class="btn suggested pill" @click="go('review')">{{ reviewLabel }}</button>
      </div>
    </main>

    <div id="menu" popover="auto" class="popover" @toggle="placePopover">
      <button type="button" class="item" data-dialog="prefs" @click="openDialog('prefs')"><span>{{ shell.preferences }}</span><kbd>Ctrl ,</kbd></button>
      <button type="button" class="item" data-dialog="keys" @click="openDialog('keys')"><span>{{ shell.shortcuts }}</span><kbd>Ctrl ?</kbd></button>
      <button type="button" class="item" data-dialog="about" @click="openDialog('about')"><span>{{ shell.about }}</span></button>
    </div>
    <AppDialogs
      :copy="copy"
      :locale="initialState.locale"
      :base-path="initialState.basePath"
      :theme="theme"
      :language="language"
      @theme="setTheme"
      @language="setLanguage"
    />
  </div>
</template>
