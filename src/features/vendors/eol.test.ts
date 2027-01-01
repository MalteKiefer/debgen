import { describe, expect, it } from 'vitest'
import { EOL, isSupported } from './eol'
import { REPOSITORY_SOURCES } from './sources'

describe('end of life', () => {
  it('hides a source the day after its date', () => {
    expect(isSupported('ceph-squid', '2026-12-02')).toBe(true)
    expect(isSupported('ceph-squid', '2026-12-03')).toBe(false)
    expect(isSupported('brave-browser', '2999-01-01')).toBe(true)
  })

  it('dates only known sources', () => {
    const ids = new Set(REPOSITORY_SOURCES.map(source => source.id))
    expect(Object.keys(EOL).filter(id => !ids.has(id))).toEqual([])
  })
})
