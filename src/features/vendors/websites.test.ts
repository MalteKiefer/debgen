import { describe, expect, it } from 'vitest'
import { VENDOR_PRODUCTS } from './catalog'
import { WEBSITES, websiteOf } from './websites'

describe('program websites', () => {
  it('gives every maintainer-repository program its own website', () => {
    const shared = VENDOR_PRODUCTS.filter(product => product.sourceId === 'kiefer-networks').map(product => product.id)
    expect(Object.keys(WEBSITES).sort()).toEqual(shared.sort())
  })

  it('links every program over HTTPS', () => {
    for (const product of VENDOR_PRODUCTS) expect(websiteOf(product), product.id).toMatch(/^https:\/\//u)
  })
})
