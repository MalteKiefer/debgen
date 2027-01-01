import { REPOSITORY_SOURCES } from './sources'

// Vendor-owned repository domains with more than one product. Shared hosts (packagecloud,
// Cloudsmith, GitHub Pages, OBS) say nothing about the publisher and are left out.
const PUBLISHERS: Readonly<Record<string, string>> = {
  '1password.com': '1Password', 'adoptium.net': 'Eclipse Adoptium', 'azul.com': 'Azul', 'bell-sw.com': 'BellSoft',
  'buildkite.com': 'Buildkite', 'ceph.com': 'Ceph', 'charm.sh': 'Charm', 'claude.ai': 'Anthropic',
  'corretto.aws': 'Amazon', 'elastic.co': 'Elastic', 'gitlab.com': 'GitLab', 'gocd.org': 'GoCD',
  'google.com': 'Google', 'googleapis.com': 'Google', 'grafana.com': 'Grafana Labs', 'hashicorp.com': 'HashiCorp',
  'influxdata.com': 'InfluxData', 'jenkins.io': 'Jenkins', 'k8s.io': 'Kubernetes', 'mariadb.com': 'MariaDB',
  'microsoft.com': 'Microsoft', 'mozilla.org': 'Mozilla', 'mullvad.net': 'Mullvad', 'mysql.com': 'MySQL',
  'nginx.org': 'NGINX', 'nic.cz': 'CZ.NIC', 'onlyoffice.com': 'ONLYOFFICE', 'opensearch.org': 'OpenSearch',
  'openvpn.net': 'OpenVPN', 'powerdns.com': 'PowerDNS', 'proxmox.com': 'Proxmox', 'sublimetext.com': 'Sublime HQ',
  'wazuh.com': 'Wazuh', 'zabbix.com': 'Zabbix',
}

const bySource = new Map(REPOSITORY_SOURCES.flatMap((source) => {
  const domain = new URL(source.locations[0]!.uri).hostname.split('.').slice(-2).join('.')
  const publisher = PUBLISHERS[domain]
  return publisher ? [[source.id, publisher] as const] : []
}))

export const publisherOf = (sourceId: string): string | undefined => bySource.get(sourceId)

const sourcesWithNotes = new Set(REPOSITORY_SOURCES.filter((source) => source.warnings.length > 0).map((source) => source.id))

export const sourceHasNotes = (sourceId: string): boolean => sourcesWithNotes.has(sourceId)
