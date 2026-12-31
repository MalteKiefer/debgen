import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { VENDOR_PRODUCTS } from '../../src/features/vendors/catalog'
import { APP_ICONS } from '../../src/workbench/app-icons'

describe('program logos', () => {
  it('lists exactly the shipped files, each for a catalog product', () => {
    const files = Object.entries(APP_ICONS).map(([id, extension]) => `${id}.${extension}`)
    expect(readdirSync('public/app-icons').sort()).toEqual(files.sort())
    const ids = new Set(VENDOR_PRODUCTS.map(product => product.id))
    expect(Object.keys(APP_ICONS).filter(id => !ids.has(id))).toEqual([])
  })

  it('ships no SVG with scripts or external references', () => {
    const unsafe = readdirSync('public/app-icons').filter(name => name.endsWith('.svg')).filter(name =>
      /<script|\son[a-z]+\s*=|<foreignObject|href\s*=\s*["'](?!#|data:)|url\(\s*["']?http/i.test(readFileSync(`public/app-icons/${name}`, 'utf8')))
    expect(unsafe).toEqual([])
  })
})
