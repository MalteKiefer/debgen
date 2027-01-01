<script setup lang="ts">
import AppTile from './AppTile.vue'
import { computed } from 'vue'
import { getVendorCompatibility } from '../../features/vendors/compatibility'
import type { SupportedLocale } from '../../i18n/locales'
import { matchesSearch } from '../../i18n/format'
import { publisherOf } from '../../features/vendors/publishers'
import { websiteOf } from '../../features/vendors/websites'
import { activeFilters, matchesFilters, type Filters } from '../filters'
import type { SiteCopy } from '../../site/locales'
import type { WorkbenchState } from '../state'
import { camelKey, categoryGroups, fill } from '../text'
import type { WorkbenchHydrationProduct } from '../types'

const props = defineProps<{
  copy: SiteCopy
  locale: SupportedLocale
  products: readonly WorkbenchHydrationProduct[]
  state: WorkbenchState
  /** A sidebar page: 'all', 'selected', 'search', a category, or one that does not filter the list. */
  view: string
  query: string
  filters: Filters
}>()

const emit = defineEmits<{
  toggle: [id: string, checked: boolean]
  clearFilters: []
}>()

const ui = computed(() => props.copy.ui)
const lookup = (messages: object, key: string): string | undefined => (messages as Readonly<Record<string, string>>)[camelKey(key)]

const unavailableReason = (product: WorkbenchHydrationProduct): string | null => {
  const result = getVendorCompatibility(product as never, props.state.release, props.state.architecture)
  if (result.compatible) return null
  const { reason } = result
  return reason.code === 'unsupported-release'
    ? fill(ui.value.compatibility.unsupportedRelease, { release: reason.release, product: product.name, supported: reason.supportedReleases.join(', ') })
    : fill(ui.value.compatibility.unsupportedArchitecture, { architecture: reason.architecture, product: product.name, supported: reason.supportedArchitectures.join(', ') })
}

const groups = computed(() => categoryGroups(props.products, ui.value.categories, props.locale).map(({ category, title, products }) => ({
  category,
  title,
  rows: products.map(product => ({ product, reason: unavailableReason(product), title })),
})))

const visible = (product: WorkbenchHydrationProduct, category: string, compatible: boolean): boolean => {
  if (props.view === 'selected') return selected(product.id)
  if (!matchesFilters(product, props.filters, compatible)) return false
  if (props.view === 'search') return matchesSearch(props.query, [product.name, category, publisherOf(product.sourceId) ?? ''], [product.id, ...product.packages], props.locale)
  return !groups.value.some(group => group.category === props.view) || product.category === props.view
}

const shown = computed(() => new Set(groups.value.flatMap(group => group.rows.filter(row => visible(row.product, row.title, !row.reason)).map(row => row.product.id))))

const selected = (id: string): boolean => props.state.repositories.includes(id)

const onToggle = (id: string, event: Event): void => {
  emit('toggle', id, (event.currentTarget as unknown as { checked: boolean }).checked)
}

const reportIssueUrl = (product: WorkbenchHydrationProduct): string => {
  const params = new URLSearchParams({
    title: `Broken repository: ${product.name} (${product.id})`,
    body: [
      `Repository: ${product.name}`,
      `Catalog ID: ${product.id}`,
      `Category: ${product.category}`,
      `Packages: ${product.packages.join(', ')}`,
      '',
      'What is broken?',
      '',
      'Expected behavior:',
    ].join('\n'),
  })
  return `https://github.com/MalteKiefer/debgen/issues/new?${params.toString()}`
}
</script>

<template>
  <section aria-labelledby="software-title">
    <h2 id="software-title" class="visually-hidden">{{ copy.sections.software }}</h2>
    <p class="software__count visually-hidden" role="status" aria-live="polite">{{ fill(copy.software.selected, { count: state.repositories.length }) }}</p>
    <p class="desc" :class="{ 'is-off': view === 'selected' || view === 'search' }">{{ copy.shell.fitHint }}</p>
    <div v-if="shown.size === 0" class="status">
      <span class="sym" :class="view === 'selected' ? 'sym--selected' : 'sym--search'" aria-hidden="true" />
      <h2>{{ view === 'selected' ? copy.shell.nothingSelected : ui.vendor.empty }}</h2>
      <p v-if="view === 'selected'">{{ copy.shell.nothingSelectedHint }}</p>
      <button v-else-if="activeFilters(filters)" type="button" class="btn pill" @click="emit('clearFilters')">{{ ui.vendor.filters.clear }}</button>
    </div>
    <div v-for="group in groups" :key="group.category" class="group" :class="{ 'is-off': !group.rows.some(row => shown.has(row.product.id)) }">
      <h3>{{ group.title }}</h3>
      <ul class="boxed">
        <li
          v-for="{ product, reason } in group.rows"
          :key="product.id"
          class="product"
          :class="{ 'is-off': !shown.has(product.id) }"
          :data-repository-id="product.id"
          :data-unavailable="reason ? 'true' : undefined"
        >
          <label class="row">
            <AppTile :id="product.id" :name="product.name" :category="product.category" />
            <span class="row__title">
              {{ product.name }}
              <small v-if="reason">{{ reason }}</small>
              <small v-else>{{ lookup(ui.vendor.origins, product.provenance) ?? product.provenance }} · <code>{{ product.packages.join(' ') }}</code></small>
              <small v-if="!reason && product.supportLevel !== 'explicit'" class="tag">{{ lookup(ui.vendor.support, product.supportLevel) ?? product.supportLevel }}</small>
            </span>
            <input
              type="checkbox"
              name="repository"
              :value="product.id"
              :checked="!reason && selected(product.id)"
              :disabled="Boolean(reason)"
              role="switch"
              class="switch"
              :aria-label="fill(ui.vendorCard.selectAria, { product: product.name })"
              @change="onToggle(product.id, $event)"
            >
          </label>
          <a
            class="product__link"
            :href="websiteOf(product)"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="fill(ui.vendorCard.websiteAria, { product: product.name })"
            :title="ui.vendorCard.website"
          ><span class="sym sym--website" aria-hidden="true" /></a>
          <a
            class="product__link"
            :href="reportIssueUrl(product)"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="fill(ui.vendorCard.reportIssueAria, { product: product.name })"
            :title="ui.vendorCard.reportIssue"
          ><span class="sym sym--report" aria-hidden="true" /></a>
        </li>
      </ul>
    </div>
  </section>
</template>
