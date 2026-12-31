import { publisherOf, sourceHasNotes } from '../features/vendors/publishers'
import type { WorkbenchHydrationProduct } from './types'

export interface Filters {
  readonly publishers: readonly string[]
  readonly origins: readonly string[]
  readonly support: readonly string[]
  readonly compatibleOnly: boolean
  readonly withoutNotes: boolean
}

export type FilterList = 'publishers' | 'origins' | 'support'

export const NO_FILTERS: Filters = { publishers: [], origins: [], support: [], compatibleOnly: false, withoutNotes: false }

export const filterValue: Readonly<Record<FilterList, (product: WorkbenchHydrationProduct) => string | undefined>> = {
  publishers: (product) => publisherOf(product.sourceId),
  origins: (product) => product.provenance,
  support: (product) => product.supportLevel,
}

export const activeFilters = (filters: Filters): number => (
  filters.publishers.length + filters.origins.length + filters.support.length
  + Number(filters.compatibleOnly) + Number(filters.withoutNotes)
)

/** Values of one list are alternatives; the lists and switches narrow each other. */
export const matchesFilters = (product: WorkbenchHydrationProduct, filters: Filters, compatible: boolean): boolean => (
  (['publishers', 'origins', 'support'] as const).every((list) => (
    filters[list].length === 0 || filters[list].includes(filterValue[list](product) ?? '')
  ))
  && (!filters.compatibleOnly || compatible)
  && (!filters.withoutNotes || (product.warningKeys.length === 0 && !sourceHasNotes(product.sourceId)))
)
