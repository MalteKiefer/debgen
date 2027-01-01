// Weekly check of the catalog against the live repositories: does every Release file
// still exist, and does a vendor publish a newer version channel than the one we offer?
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { REPOSITORY_SOURCES } from '../src/features/vendors/sources'
import type { RepositoryLocation, RepositorySource } from '../src/features/vendors/model'

// Sources that carry a version in their URL, suite or component.
// `find` is that version as written there; `ignore` lists newer channels we reject.
export const VERSIONED: Readonly<Record<string, { find: string, ignore?: readonly string[] }>> = {
  'kubernetes-v1-36': { find: '1.36' },
  'mongodb-community-8-0': { find: '8.0' },
  'mariadb-community-11-8': { find: '11.8' },
  'zabbix-7-4': { find: '7.4' },
  'elastic-9': { find: '9' },
  'teleport-18': { find: '18' },
  'wazuh': { find: '4' },
  'mysql-8-4': { find: '8.4' },
  'opensearch-3': { find: '3' },
  'opensearch-dashboards-3': { find: '3' },
  'odoo': { find: '19.0' },
  'haproxy-debian-3-2': { find: '3.2' },
  'powerdns-auth': { find: '50' },
  'powerdns-recursor': { find: '53' },
  'dnsdist': { find: '20' },
  'emqx-enterprise': { find: '6' },
  'rudder': { find: '9.2' },
  'openproject': { find: '18' },
  'fluent-package': { find: '6' },
  'cloudstack': { find: '4.23' },
  'confluent-platform-8-4': { find: '8.4' },
  'opensips-4-0': { find: '4.0' },
  'dovecot-ce-2-4': { find: '2.4' },
  'scylladb': { find: '2026.4' },
  'isc-kea-3-2': { find: '3-2' },
  'cri-o': { find: '1.35' },
  'netxms': { find: '7' },
  'beegfs-8': { find: '8.3' },
  'graylog-server': { find: '7.2' },
  'centreon-monitoring-agent': { find: '25.10' },
  'defguard-client': { find: '2.0' },
  'linbit-drbd-proxmox': { find: '9' },
  'llvm': { find: '21' },
  'moosefs': { find: '4' },
  'fish-shell': { find: '4' },
}

// Digits that are not a product version.
export const UNVERSIONED: readonly string[] = [
  'influxdb-3-core', 'microsoft-prod', 'syncthing', 'datadog', 'lutris', 'angie', 'nvidia-cuda', 'k6', 'bazel', 'vector', 'crystal', 'bird2', 'zammad', 'egroupware', 'zeek', 'bareos', 'lemonldap-ng', 'grommunio', 'openvpn3-client',
]

const releaseUrl = ({ uri, suite }: RepositoryLocation): string => {
  const base = uri.replace(/\/*$/u, '/')
  if (suite === '/' || suite === './') return `${base}Release`
  return suite.endsWith('/') ? `${base}${suite}Release` : `${base}dists/${suite}/Release`
}

// Next versions in the same notation: 7.4 -> 7.5 ... 9.0, 18 -> 19 ..., 3-2 -> 3-3 ...
export const candidates = (version: string): string[] => {
  const separator = /[.-]/u.exec(version)?.[0]
  const [major, minor] = version.split(/[.-]/u).map(Number) as [number, number?]
  if (minor === undefined) return [1, 2, 3, 4, 5, 6, 7].map(step => String(major + step))
  return [
    ...[1, 2, 3, 4, 5, 6].map(step => `${major}${separator}${minor + step}`),
    ...[1, 2].flatMap(step => [0, 1, 2, 3, 4].map(next => `${major + step}${separator}${next}`)),
  ]
}

export const replaceVersion = (location: RepositoryLocation, from: string, to: string): RepositoryLocation => {
  const pattern = new RegExp(`(?<![0-9.])${from.replaceAll('.', '\\.')}(?![0-9]|\\.[0-9])`, 'gu')
  const swap = (value: string): string => value.replace(pattern, to)
  return { ...location, uri: swap(location.uri), suite: swap(location.suite), components: location.components.map(swap) }
}

// `undefined`: the server says the file is not there. `null`: it did not answer properly.
const fetchRelease = async (url: string): Promise<string | undefined | null> => {
  let failed = false
  for (const name of [url, url.replace(/Release$/u, 'InRelease')]) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(name, { signal: AbortSignal.timeout(60_000), headers: { 'user-agent': 'Debian APT-HTTP/1.3' } })
        if (response.ok) return await response.text()
        if (response.status < 500) break
        failed = true
      } catch {
        failed = true
      }
    }
  }
  return failed ? null : undefined
}

// A channel exists when its Release file indexes a non-empty package list for what we would write.
export const hasChannel = (release: string | undefined, location: RepositoryLocation): boolean => {
  if (release === undefined) return false
  const files = [...release.matchAll(/^ [0-9a-f]+\s+(\d+)\s+(\S*Packages(?:\.gz|\.xz|\.bz2)?)\r?$/gmu)]
    .map(match => ({ size: Number(match[1]), path: match[2]! }))
  if (files.length === 0) return false
  // A compressed empty file is still a few dozen bytes.
  const filled = files.filter(file => file.size > (file.path.endsWith('Packages') ? 0 : 64))
  if (location.components.length === 0) return filled.length > 0
  const architectures = [...location.architectures, 'all']
  return location.components.every(component => filled.some(file => (
    architectures.some(architecture => file.path.startsWith(`${component}/binary-${architecture}/`))
  )))
}

const pool = async <T>(items: readonly T[], work: (item: T) => Promise<void>): Promise<void> => {
  const queue = [...items]
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item)
  }))
}

export const checkRepositories = async (sources: readonly RepositorySource[] = REPOSITORY_SOURCES) => {
  const broken: string[] = []
  const unreachable: string[] = []
  const newer: string[] = []

  await pool(sources, async (source) => {
    // Subscription repositories answer 401 to everyone else, so they cannot be checked.
    for (const location of source.warnings.includes('proxmox-subscription') ? [] : source.locations) {
      const url = releaseUrl(location)
      const release = await fetchRelease(url)
      if (release === null) unreachable.push(`${source.id}: ${url}`)
      else if (!hasChannel(release, location)) broken.push(`${source.id}: ${url}`)
    }

    const watch = VERSIONED[source.id]
    if (!watch) return
    const location = source.locations[0]!
    const found: string[] = []
    for (const version of candidates(watch.find)) {
      if (watch.ignore?.includes(version)) continue
      const next = replaceVersion(location, watch.find, version)
      const release = await fetchRelease(releaseUrl(next))
      if (release !== null && hasChannel(release, next)) found.push(version)
    }
    if (found.length) newer.push(`${source.id}: offers ${watch.find}, also published: ${found.join(', ')}`)
  })

  const unique = (lines: string[]) => [...new Set(lines)].sort()
  return { broken: unique(broken), unreachable: unique(unreachable), newer: unique(newer) }
}

const section = (title: string, lines: readonly string[]): string[] => (
  lines.length ? [`## ${title}`, '', ...lines.map(line => `- ${line}`), ''] : []
)

export const formatReport = ({ broken, unreachable, newer }: Awaited<ReturnType<typeof checkRepositories>>): string => [
  ...section('Newer version channels', newer),
  ...section('Release file missing, or no packages for our component', broken),
  ...section('Server did not answer', unreachable),
].join('\n')

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  checkRepositories().then((result) => {
    const report = formatReport(result)
    process.stdout.write(report)
    if (report) process.exitCode = 1
  }).catch((error: unknown) => {
    console.error(error)
    process.exitCode = 2
  })
}
