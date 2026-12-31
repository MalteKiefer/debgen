import { describe, expect, it } from 'vitest'
import { VENDOR_PRODUCTS } from '../../src/features/vendors/catalog'
import { publisherOf } from '../../src/features/vendors/publishers'
import { activeFilters, matchesFilters, NO_FILTERS, type Filters } from '../../src/workbench/filters'

const names = (filters: Partial<Filters>, compatible = true): string[] => VENDOR_PRODUCTS
  .filter((product) => matchesFilters(product, { ...NO_FILTERS, ...filters }, compatible))
  .map((product) => product.id)

describe('catalog filters', () => {
  it('keeps every product when nothing is selected', () => {
    expect(names({})).toHaveLength(VENDOR_PRODUCTS.length)
    expect(activeFilters(NO_FILTERS)).toBe(0)
  })

  it('treats values of one list as alternatives and lists as restrictions', () => {
    const microsoft = names({ publishers: ['Microsoft'] })
    const hashicorp = names({ publishers: ['HashiCorp'] })
    expect(microsoft).toContain('visual-studio-code')
    expect(names({ publishers: ['Microsoft', 'HashiCorp'] })).toHaveLength(microsoft.length + hashicorp.length)
    expect(names({ publishers: ['Microsoft'], origins: ['community-endorsed'] })).toEqual([])
  })

  it('does not treat shared repository hosts as a publisher', () => {
    expect(publisherOf('tabby')).toBeUndefined()
    expect(publisherOf('caddy')).toBeUndefined()
  })

  it('applies the two switches', () => {
    expect(names({ compatibleOnly: true }, false)).toEqual([])
    expect(names({ withoutNotes: true })).not.toContain('proxmox-ve')
    expect(names({ withoutNotes: true })).toContain('visual-studio-code')
  })
})
