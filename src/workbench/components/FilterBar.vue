<script setup lang="ts">
import { computed } from 'vue'
import type { SupportedLocale } from '../../i18n/locales'
import type { SiteCopy } from '../../site/locales'
import { activeFilters, filterValue, NO_FILTERS, type FilterList, type Filters } from '../filters'
import { placePopover } from '../popover'
import { camelKey } from '../text'
import type { WorkbenchHydrationProduct } from '../types'

const props = defineProps<{
  copy: SiteCopy
  locale: SupportedLocale
  products: readonly WorkbenchHydrationProduct[]
  filters: Filters
}>()

const emit = defineEmits<{
  change: [filters: Filters]
}>()

const labels = computed(() => props.copy.ui.vendor)

const lists = computed(() => {
  const { compare } = new Intl.Collator(props.locale, { numeric: true, sensitivity: 'base' })
  const { filters: text, origins, support } = labels.value
  const titles: Readonly<Record<FilterList, readonly [string, Readonly<Record<string, string>>]>> = {
    publishers: [text.publisherLabel, {}],
    origins: [text.originLabel, origins],
    support: [text.supportLabel, support],
  }
  return (Object.keys(titles) as FilterList[]).map((key) => {
    const [title, names] = titles[key]
    const counts = new Map<string, number>()
    for (const product of props.products) {
      const value = filterValue[key](product)
      if (value !== undefined) counts.set(value, (counts.get(value) ?? 0) + 1)
    }
    const options = [...counts]
      .map(([value, count]) => ({ value, count, name: names[camelKey(value)] ?? value }))
      .sort((left, right) => compare(left.name, right.name))
    return { key, title, options }
  })
})

const switches = computed(() => [
  { key: 'compatibleOnly' as const, title: labels.value.filters.compatible },
  { key: 'withoutNotes' as const, title: labels.value.filters.withoutNotes },
])

const toggle = (key: FilterList, value: string): void => emit('change', {
  ...props.filters,
  [key]: props.filters[key].includes(value)
    ? props.filters[key].filter((selected) => selected !== value)
    : [...props.filters[key], value],
})
</script>

<template>
  <div class="filterbar" role="group" :aria-label="labels.filters.title">
    <template v-for="list in lists" :key="list.key">
      <button type="button" class="btn chip" :class="{ active: filters[list.key].length }" :popovertarget="`filter-${list.key}`">
        {{ list.title }}<span v-if="filters[list.key].length">({{ filters[list.key].length }})</span><span class="sym sym--down" aria-hidden="true" />
      </button>
      <div :id="`filter-${list.key}`" popover="auto" class="popover" @toggle="placePopover">
        <fieldset>
          <legend>{{ list.title }}</legend>
          <label v-for="option in list.options" :key="option.value" class="item">
            <span>{{ option.name }} <small>{{ option.count }}</small></span>
            <input type="checkbox" :value="option.value" :checked="filters[list.key].includes(option.value)" @change="toggle(list.key, option.value)">
            <span class="sym sym--selected" aria-hidden="true" />
          </label>
        </fieldset>
      </div>
    </template>
    <button
      v-for="item in switches"
      :key="item.key"
      type="button"
      class="btn chip"
      :class="{ active: filters[item.key] }"
      :data-filter="item.key"
      :aria-pressed="filters[item.key]"
      @click="emit('change', { ...filters, [item.key]: !filters[item.key] })"
    >{{ item.title }}</button>
    <button v-if="activeFilters(filters)" type="button" class="btn flat chip" data-filter="clear" @click="emit('change', NO_FILTERS)">{{ labels.filters.clear }}</button>
  </div>
</template>
