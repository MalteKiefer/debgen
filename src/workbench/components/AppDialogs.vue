<script setup lang="ts">
import { computed } from 'vue'
import { version } from '../../../package.json'
import { VENDOR_PRODUCTS } from '../../features/vendors/catalog'
import { REPOSITORY_SOURCES } from '../../features/vendors/sources'
import { SUPPORTED_LOCALES, type SupportedLocale } from '../../i18n/locales'
import type { SiteCopy } from '../../site/locales'
import { sitePath } from '../../site/routes'
import { fill } from '../text'
import ComboRow from './ComboRow.vue'

export type Theme = 'system' | 'light' | 'dark'

const props = defineProps<{
  copy: SiteCopy
  locale: SupportedLocale
  basePath: string
  theme: Theme
  language: SupportedLocale | 'system'
}>()

const emit = defineEmits<{
  theme: [theme: Theme]
  language: [language: SupportedLocale | 'system']
}>()

const REPOSITORY_URL = 'https://github.com/MalteKiefer/debgen'
const THEMES: readonly Theme[] = ['system', 'light', 'dark']

const shell = computed(() => props.copy.shell)
const names = computed(() => props.copy.ui.locale.names)
const themeLabel = (theme: Theme): string => ({ system: shell.value.followSystem, light: shell.value.light, dark: shell.value.dark })[theme]
const localeHref = (locale: SupportedLocale): string => `${props.basePath}${sitePath(locale).slice(1)}`

const links = computed(() => [
  { label: shell.value.website, href: 'https://debgen.org/' },
  { label: props.copy.footer.source, href: REPOSITORY_URL },
  { label: props.copy.footer.report, href: `${REPOSITORY_URL}/issues/new` },
  { label: 'Docs', href: `${REPOSITORY_URL}#readme` },
  { label: 'API', href: `${props.basePath}api/v1/catalog.json` },
])

const catalog = computed(() => fill(props.copy.footer.catalog, { products: VENDOR_PRODUCTS.length, sources: REPOSITORY_SOURCES.length }))

const shortcuts = computed(() => [
  [shell.value.preferences, 'Ctrl ,'],
  [props.copy.ui.vendor.searchLabel, 'Ctrl F  /'],
  [shell.value.system, 'Alt 1'],
  [shell.value.all, 'Alt 2'],
  [shell.value.selected, 'Alt 3'],
  [shell.value.previousNext, 'Alt ↑ ↓'],
  [shell.value.review, 'Ctrl Enter'],
  [shell.value.backToSections, 'Alt ←'],
  [shell.value.moveRows, '↑ ↓'],
  [shell.value.toggle, 'Space'],
  [shell.value.shortcuts, 'Ctrl ?'],
  [shell.value.closeOverlay, 'Esc'],
] as const)
</script>

<template>
  <dialog id="prefs" aria-labelledby="prefs-title">
    <form method="dialog" class="headerbar">
      <span />
      <h2 id="prefs-title" class="headerbar__title">{{ shell.preferences }}</h2>
      <span><button class="btn flat" :aria-label="shell.close"><span class="sym sym--close" aria-hidden="true" /></button></span>
    </form>
    <section class="group">
      <h3>{{ shell.appearance }}</h3>
      <ul class="boxed">
        <ComboRow id="combo-style" :label="shell.style" :value="themeLabel(theme)">
          <label v-for="option in THEMES" :key="option" class="item">
            <span>{{ themeLabel(option) }}</span>
            <input type="radio" name="style" :value="option" :checked="theme === option" @change="emit('theme', option)">
            <span class="sym sym--selected" aria-hidden="true" />
          </label>
        </ComboRow>
        <ComboRow id="combo-language" :label="copy.ui.locale.label" :value="language === 'system' ? shell.followSystem : names[language]">
          <nav :aria-label="copy.ui.locale.label">
            <a class="item" :href="basePath" data-language="system" :aria-current="language === 'system' ? 'true' : undefined" @click="emit('language', 'system')"><span>{{ shell.followSystem }}</span><span class="sym sym--selected" aria-hidden="true" /></a>
            <a
              v-for="option in SUPPORTED_LOCALES"
              :key="option"
              class="item"
              :href="localeHref(option)"
              :hreflang="option"
              :lang="option"
              :aria-current="language === option ? 'page' : undefined"
              @click="emit('language', option)"
            ><span>{{ names[option] }}</span><span class="sym sym--selected" aria-hidden="true" /></a>
          </nav>
        </ComboRow>
      </ul>
    </section>
  </dialog>

  <dialog id="keys" aria-labelledby="keys-title">
    <form method="dialog" class="headerbar">
      <span />
      <h2 id="keys-title" class="headerbar__title">{{ shell.shortcuts }}</h2>
      <span><button class="btn flat" :aria-label="shell.close"><span class="sym sym--close" aria-hidden="true" /></button></span>
    </form>
    <ul class="boxed">
      <li v-for="[name, keys] in shortcuts" :key="keys" class="row"><span class="row__title">{{ name }}</span><kbd>{{ keys }}</kbd></li>
    </ul>
  </dialog>

  <dialog id="about" aria-labelledby="about-title">
    <form method="dialog" class="headerbar">
      <span />
      <h2 id="about-title" class="headerbar__title">{{ shell.about }}</h2>
      <span><button class="btn flat" :aria-label="shell.close"><span class="sym sym--close" aria-hidden="true" /></button></span>
    </form>
    <div class="about">
      <img class="logo" alt="" :src="`${basePath}favicon.svg`">
      <h2>DebGen</h2>
      <p>{{ shell.tagline }}</p>
      <p>Malte Kiefer</p>
      <span class="version">{{ version }}</span>
      <ul class="boxed">
        <li v-for="link in links" :key="link.href"><a class="row" :href="link.href" target="_blank" rel="noopener noreferrer"><span class="row__title">{{ link.label }}</span><span aria-hidden="true">↗</span></a></li>
      </ul>
      <p class="desc">{{ copy.footer.notAffiliated }}</p>
      <p class="desc">{{ catalog }}</p>
      <p class="desc">GNOME Adwaita icon theme: LGPL-3.0 / CC BY-SA 3.0</p>
    </div>
  </dialog>
</template>
