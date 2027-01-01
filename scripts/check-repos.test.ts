import { describe, expect, it } from 'vitest'
import { REPOSITORY_SOURCES } from '../src/features/vendors/sources'
import { candidates, hasChannel, isPreRelease, replaceVersion, OLDER, UNVERSIONED, VERSIONED } from './check-repos'

const versionsIn = (id: string): string[] => REPOSITORY_SOURCES.find(source => source.id === id)!.locations
  .flatMap(location => [location.uri, location.suite, ...location.components])

describe('repository check', () => {
  it('watches every source that names a version', () => {
    const unlisted = REPOSITORY_SOURCES
      .filter(source => !(source.id in VERSIONED) && !UNVERSIONED.includes(source.id) && !OLDER.includes(source.id))
      .filter(source => versionsIn(source.id).some(value => /(?<=[-_/. v])\d+\.(?:\d+|x)(?=$|[-_/.])|\/\d+(?=$|\/)/u.test(value)))
      .map(source => source.id)
    expect(unlisted).toEqual([])
  })

  it('changes the location for every watched version', () => {
    for (const [id, { find }] of Object.entries(VERSIONED)) {
      const location = REPOSITORY_SOURCES.find(source => source.id === id)?.locations[0]
      expect(location, id).toBeDefined()
      expect(replaceVersion(location!, find, '999'), id).not.toEqual(location)
    }
  })

  it('counts a channel only when it has packages', () => {
    const location = { ...REPOSITORY_SOURCES[0]!.locations[0]!, components: ['main'], architectures: ['amd64' as const] }
    expect(hasChannel('SHA256:\n abc 120 main/binary-amd64/Packages\n', location)).toBe(true)
    expect(hasChannel('SHA256:\n abc 0 main/binary-amd64/Packages\n abc 20 main/binary-amd64/Packages.gz\n', location)).toBe(false)
    expect(hasChannel(undefined, location)).toBe(false)
    expect(candidates('3-2')).toContain('3-4')
    expect(candidates('7.4')).toContain('8.0')
  })

  it('recognises a channel that only has pre-releases', () => {
    const entry = (version: string) => `Package: app\nVersion: ${version}`
    expect(isPreRelease([entry('5.2.0~alpha1-1'), entry('7.3.0-1.alpha.1'), entry('5.5.0~rc1-1')].join('\n\n'), ['app'])).toBe(true)
    expect(isPreRelease([entry('5.2.0~rc1-1'), entry('5.2.0-1')].join('\n\n'), ['app'])).toBe(false)
    expect(isPreRelease(entry('5.2.0~alpha1'), ['other'])).toBe(false)
  })
})
