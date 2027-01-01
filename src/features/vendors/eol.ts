import { VENDOR_PRODUCTS } from './catalog'
import { REPOSITORY_SOURCES } from './sources'

// Vendor end-of-life dates by source. After its date a source is left out of the
// site and API at the next build; Pages rebuilds daily.
export const EOL: Readonly<Record<string, string>> = {
  'centreon-monitoring-agent': '2027-04-30',
  'centreon-monitoring-agent-24-10': '2027-10-31',
  'centreon-monitoring-agent-26-10': '2029-10-31',
  'ceph-squid': '2026-12-02',
  'clickhouse-lts': '2027-08-27',
  'confluent-platform-7-9': '2027-02-19',
  'confluent-platform-8-2': '2027-03-04',
  'confluent-platform-8-3': '2027-06-17',
  'dnsdist': '2027-07-02',
  'elastic-8': '2027-07-15',
  'graylog-server': '2027-10-13',
  'graylog-server-7-1': '2027-05-04',
  'haproxy-debian-2-6': '2027-04-01',
  'haproxy-debian-2-8': '2028-04-01',
  'haproxy-debian-3-0': '2029-04-01',
  'haproxy-debian-3-4': '2031-04-01',
  'haproxy-debian-3-5': '2028-01-01',
  'kubernetes-v1-35': '2027-02-28',
  'kubernetes-v1-37': '2027-10-28',
  'kubernetes-v1-38': '2028-02-28',
  'mariadb-community-10-11': '2028-02-16',
  'mariadb-community-11-4': '2029-05-29',
  'mariadb-community-12-3': '2029-06-12',
  'mariadb-community-13-1': '2027-03-31',
  'mongodb-community-7-0': '2027-08-31',
  'mongodb-community-8-3': '2029-10-31',
  'mongodb-community-9-0': '2031-10-31',
  'mysql-9-7': '2034-04-30',
  'proxmox-ceph-squid': '2026-12-02',
  'proxmox-ceph-squid-enterprise': '2026-12-02',
  'proxmox-ceph-squid-test': '2026-12-02',
  'rudder-9-1': '2027-04-22',
  'teleport-19': '2028-11-30',
  'zabbix-6-0': '2027-02-28',
  'zabbix-7-0': '2029-06-30',
  'zabbix-8-0': '2031-11-30',
}

export const isSupported = (sourceId: string, today = new Date().toISOString().slice(0, 10)): boolean => (
  (EOL[sourceId] ?? today) >= today
)

export const SUPPORTED_SOURCES = REPOSITORY_SOURCES.filter(source => isSupported(source.id))
export const SUPPORTED_PRODUCTS = VENDOR_PRODUCTS.filter(product => isSupported(product.sourceId))
