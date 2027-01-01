// Weekly check of the catalog against the live repositories: does every Release file
// still exist, and does a vendor publish a newer version channel than the one we offer?
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { VENDOR_PRODUCTS } from '../src/features/vendors/catalog'
import { REPOSITORY_SOURCES } from '../src/features/vendors/sources'
import type { RepositoryLocation, RepositorySource } from '../src/features/vendors/model'

// Sources that carry a version in their URL, suite or component.
// `find` is that version as written there; `ignore` lists newer channels we reject.
export const VERSIONED: Readonly<Record<string, { find: string, ignore?: readonly string[] }>> = {
  'elastic-9': { find: '9' },
  'opensearch-3': { find: '3' },
  'opensearch-dashboards-3': { find: '3' },
  'odoo': { find: '19.0', ignore: ['20.0'] },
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
  'graylog-server': { find: '7.2' },
  'centreon-monitoring-agent': { find: '25.10' },
  'defguard-client': { find: '2.0' },
  'linbit-drbd-proxmox': { find: '9' },
  'moosefs': { find: '4', ignore: ['5'] },
  'fish-shell': { find: '4' },
  'beegfs-8-5': { find: '8.5' },
  'bird-3': { find: '3' },
  'centreon-monitoring-agent-26-10': { find: '26.10' },
  'dnsdist-2-1': { find: '21' },
  'kubernetes-v1-38': { find: '1.38' },
  'llvm-23': { find: '23' },
  'mariadb-community-13-1': { find: '13.1' },
  'mongodb-community-9-0': { find: '9.0' },
  'mysql-9-7': { find: '9.7' },
  'powerdns-auth-5-1': { find: '51' },
  'powerdns-recursor-5-4': { find: '54' },
  'teleport-19': { find: '19' },
  'zabbix-8-0': { find: '8.0' },
  'haproxy-debian-3-5': { find: '3.5' },
  'openvox-agent-9': { find: '9' },
  'wazuh-5': { find: '5' },
}

// Older channels we still offer. Only the newest of a product is probed.
export const OLDER: readonly string[] = [
  'beegfs-8', 'beegfs-8-4', 'centreon-monitoring-agent-24-10', 'clickhouse-lts', 'confluent-platform-7-9', 'confluent-platform-8-2', 'confluent-platform-8-3', 'cri-o-1-36', 'cri-o-1-37', 'dnsdist', 'dovecot-ce-2-3', 'elastic-8', 'emqx-enterprise-5', 'graylog-server-7-1', 'haproxy-debian-2-6', 'haproxy-debian-2-8', 'haproxy-debian-3-0', 'haproxy-debian-3-2', 'haproxy-debian-3-4', 'incus-6-0', 'incus-7-0', 'isc-kea-3-0', 'kubernetes-v1-35', 'kubernetes-v1-36', 'kubernetes-v1-37', 'llvm', 'llvm-22', 'mariadb-community-10-11', 'mariadb-community-11-4', 'mariadb-community-11-8', 'mariadb-community-12-3', 'mongodb-community-7-0', 'mongodb-community-8-0', 'mongodb-community-8-3', 'mysql-8-4', 'mysql-innovation', 'odoo-18-0', 'opensearch-2', 'opensearch-dashboards-2', 'opensips-3-6', 'powerdns-auth', 'powerdns-recursor', 'rudder-9-1', 'scylladb-2025-1', 'scylladb-2026-1', 'scylladb-2026-3', 'symas-openldap-2-5', 'symas-openldap-2-7', 'teleport-18', 'wazuh', 'zabbix-6-0', 'zabbix-7-0', 'zabbix-7-4',
]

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

const channel = ({ uri, suite, components }: RepositoryLocation): string => [uri, suite, ...components].join(' ')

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

// True when every published build of our packages is marked alpha, beta or rc.
export const isPreRelease = (index: string, names: readonly string[]): boolean => {
  const versions = index.split(/\r?\n\r?\n/u)
    .filter(entry => names.includes(/^Package: (\S+)/mu.exec(entry)?.[1] ?? ''))
    .map(entry => /^Version: (\S+)/mu.exec(entry)?.[1] ?? '')
  return versions.length > 0 && versions.every(version => /[~.+-](?:alpha|beta|rc)(?![a-z])/iu.test(version))
}

const fetchPackages = async ({ uri, suite, components, architectures }: RepositoryLocation): Promise<string> => {
  const base = uri.replace(/\/*$/u, '/')
  const urls = components.length === 0
    ? [`${base}${suite === '/' || suite === './' ? '' : suite}Packages.gz`]
    : components.map(component => `${base}dists/${suite}/${component}/binary-${architectures[0]}/Packages.gz`)
  const indexes = await Promise.all(urls.map(async (url) => {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(90_000), headers: { 'user-agent': 'Debian APT-HTTP/1.3' } })
      return response.ok ? gunzipSync(Buffer.from(await response.arrayBuffer())).toString() : ''
    } catch {
      // unreadable index: the channel is reported and a person decides
      return ''
    }
  }))
  return indexes.join('\n\n')
}

// MariaDB does not mark release candidates in package versions, so ask its release list.
const unreleasedMariaDb = async (): Promise<string[]> => {
  try {
    const response = await fetch('https://downloads.mariadb.org/rest-api/mariadb/', { signal: AbortSignal.timeout(30_000) })
    const { major_releases: releases } = await response.json() as { major_releases: { release_id: string, release_status: string }[] }
    return releases.filter(release => release.release_status !== 'Stable').map(release => release.release_id)
  } catch {
    return []
  }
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
  const unreleased = await unreleasedMariaDb()
  const offered = new Set(sources.flatMap(source => source.locations.map(channel)))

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
      if (source.id.startsWith('mariadb-community-') && unreleased.includes(version)) continue
      const next = replaceVersion(location, watch.find, version)
      if (offered.has(channel(next))) continue
      const release = await fetchRelease(releaseUrl(next))
      if (release === null || !hasChannel(release, next)) continue
      const names = VENDOR_PRODUCTS.filter(product => product.sourceId === source.id).flatMap(product => product.packages)
      if (!isPreRelease(await fetchPackages(next), names)) found.push(version)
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
