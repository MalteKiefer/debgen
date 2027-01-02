import type {
  AuxiliaryTrustDestination,
  AuxiliaryTrustFile,
  RepositoryKey,
  RepositoryLocation,
  RepositorySource,
  VendorProduct,
} from './model'
import { isVendorMdiIcon } from './icons'

const RELEASES = new Set(['trixie', 'bookworm', 'bullseye', 'forky', 'sid'])
const ARCHITECTURES = new Set(['amd64', 'arm64', 'armhf', 'i386'])
const CATEGORIES = new Set([
  'web-browsers',
  'messaging-email',
  'vpn-secure-networking',
  'remote-desktop',
  'containers-kubernetes',
  'cloud-edge',
  'infrastructure-automation',
  'data-platforms',
  'observability-logging',
  'security-secrets',
  'developer-workstation',
  'runtimes-sdks',
  'development-platforms-cicd',
  'web-servers',
  'file-synchronization',
  'virtualization',
  'games',
  'desktop-productivity',
])
const SAFE_VENDOR_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const SAFE_DEBIAN_PACKAGE = /^[a-z0-9][a-z0-9+.-]+$/
const SAFE_REPOSITORY_COMPONENT = /^[a-z0-9][a-z0-9+.-]*(?:\/[a-z0-9][a-z0-9+.-]*)*$/
const SAFE_REPOSITORY_SUITE = /^(?:\.\/)?[A-Za-z0-9][A-Za-z0-9+._-]*(?:\/[A-Za-z0-9][A-Za-z0-9+._-]*)*$/
const SAFE_EXACT_PATH_SUITE = /^(?:\/|\.\/|(?:\.\/)?[a-z0-9][a-z0-9+.-]*(?:\/[a-z0-9][a-z0-9+.-]*)*\/)$/
const FULL_OPENPGP_FINGERPRINT = /^(?:[A-F0-9]{40}|[A-F0-9]{64})$/
const SAFE_KEYRING_PATH = /^\/(?:etc\/apt\/keyrings|usr\/share\/keyrings)\/[A-Za-z0-9][A-Za-z0-9._+-]*\.(?:asc|gpg|pgp)$/

const hasRawControlCharacter = (value: string): boolean =>
  [...value].some((character) => {
    const code = character.charCodeAt(0)
    return code <= 0x1f || code === 0x7f
  })

export function normalizeOpenPgpFingerprint(fingerprint: string): string {
  return fingerprint.replace(/[\t\n\r ]/g, '').toUpperCase()
}

const SUPPORT_LEVELS = new Set(['explicit', 'generic-debian', 'repository-only'])
const PROVENANCE = new Set(['manufacturer', 'upstream', 'community-endorsed', 'maintainer'])
const KEY_FORMATS = new Set(['ascii-armored', 'binary'])
const AUXILIARY_DESTINATIONS = new Set<AuxiliaryTrustDestination>(['debsig-policy', 'debsig-keyring'])
const AUXILIARY_DESTINATION_PATHS: Readonly<Record<string, {
  readonly destination: AuxiliaryTrustDestination
  readonly path: string
}>> = {
  'onepassword-policy': {
    destination: 'debsig-policy',
    path: '/etc/debsig/policies/AC2D62742012EA22/1password.pol',
  },
  'onepassword-keyring': {
    destination: 'debsig-keyring',
    path: '/usr/share/debsig/keyrings/AC2D62742012EA22/debsig.gpg',
  },
}

const repositoryError = (sourceId: string, message: string): Error =>
  new Error(`Repository source "${sourceId}" ${message}.`)

const productError = (productId: string, message: string): Error =>
  new Error(`Vendor "${productId}" ${message}.`)

const valueId = (value: unknown): string =>
  typeof value === 'object' && value !== null && typeof (value as { id?: unknown }).id === 'string'
    ? (value as { id: string }).id
    : '<unknown>'

const requireRepositoryText = (sourceId: string, field: string, value: unknown): string => {
  if (typeof value !== 'string' || value.trim() === '') {
    throw repositoryError(sourceId, `is missing ${field} metadata`)
  }
  return value
}

const requireProductText = (productId: string, field: string, value: unknown): string => {
  if (typeof value !== 'string' || value.trim() === '') {
    throw productError(productId, `is missing ${field} metadata`)
  }
  return value
}

const requireRepositoryHttps = (sourceId: string, field: string, value: unknown): void => {
  const urlValue = requireRepositoryText(sourceId, field, value)
  if (hasRawControlCharacter(urlValue)) {
    throw repositoryError(sourceId, `${field} must be a valid HTTPS URL`)
  }
  try {
    const url = new URL(urlValue)
    if (url.protocol !== 'https:' || !url.hostname) throw new Error('not HTTPS')
  } catch {
    throw repositoryError(sourceId, `${field} must be a valid HTTPS URL`)
  }
}

const requireClosedValues = (
  sourceId: string,
  field: string,
  values: unknown,
  allowed: ReadonlySet<string>,
): readonly string[] => {
  if (!Array.isArray(values) || values.length === 0) {
    throw repositoryError(sourceId, `must define at least one ${field}`)
  }
  const seen = new Set<string>()
  for (const value of values) {
    if (typeof value !== 'string' || !allowed.has(value)) {
      throw repositoryError(sourceId, `has an unknown ${field}: ${String(value)}`)
    }
    if (seen.has(value)) throw repositoryError(sourceId, `has a duplicate ${field}: ${value}`)
    seen.add(value)
  }
  return values
}

const requireSafePath = (sourceId: string, field: string, value: unknown): void => {
  const path = requireRepositoryText(sourceId, field, value)
  const hasPathTraversal = /(^|\/)\.\.?($|\/)/.test(path) || path.includes('\\') || path.includes('//')
  if (hasPathTraversal || !SAFE_KEYRING_PATH.test(path)) {
    throw repositoryError(sourceId, `${field} is unsafe; use /etc/apt/keyrings or /usr/share/keyrings`)
  }
}

const requireFingerprints = (sourceId: string, field: string, fingerprints: unknown, allowEmpty: boolean): void => {
  if (!Array.isArray(fingerprints) || (!allowEmpty && fingerprints.length === 0)) {
    throw repositoryError(sourceId, `${field} must define ${allowEmpty ? 'an array' : 'a non-empty allowlist'}`)
  }
  const normalizedFingerprints = new Set<string>()
  for (const fingerprint of fingerprints) {
    const normalized = typeof fingerprint === 'string' ? normalizeOpenPgpFingerprint(fingerprint) : ''
    if (!FULL_OPENPGP_FINGERPRINT.test(normalized)) {
      throw repositoryError(sourceId, `${field} must contain exactly 40 or 64 hexadecimal characters`)
    }
    if (normalizedFingerprints.has(normalized)) {
      throw repositoryError(sourceId, `${field} must be unique after normalization`)
    }
    normalizedFingerprints.add(normalized)
  }
}

const isExactPathSuite = (suite: string): boolean => suite === '/' || suite.endsWith('/')

const validateLocation = (sourceId: string, location: RepositoryLocation): void => {
  if (!location || typeof location !== 'object') throw repositoryError(sourceId, 'has an invalid location')
  requireRepositoryHttps(sourceId, 'location URL', location.uri)
  requireClosedValues(sourceId, 'location release', location.releases, RELEASES)
  requireClosedValues(sourceId, 'location architecture', location.architectures, ARCHITECTURES)
  const suite = requireRepositoryText(sourceId, 'location suite', location.suite)
  if (!Array.isArray(location.components)) throw repositoryError(sourceId, 'location components must be an array')
  if (isExactPathSuite(suite)) {
    if (!SAFE_EXACT_PATH_SUITE.test(suite)) {
      throw repositoryError(sourceId, 'location suite must use a safe exact-path token grammar')
    }
    if (location.components.length !== 0) {
      throw repositoryError(sourceId, 'exact-path locations must not define components')
    }
  } else {
    // Gemfury-style repositories publish a literal "*" suite and component.
    if (suite !== '*' && !SAFE_REPOSITORY_SUITE.test(suite)) {
      throw repositoryError(sourceId, 'location suite must use a safe repository token grammar')
    }
    if (location.components.length === 0) {
      throw repositoryError(sourceId, 'normal locations must define at least one component')
    }
    if (location.components.some((component) => (
      typeof component !== 'string' || (component !== '*' && !SAFE_REPOSITORY_COMPONENT.test(component))
    ))) {
      throw repositoryError(sourceId, 'location components must use a safe repository token grammar')
    }
  }
  if (typeof location.supportLevel !== 'string' || !SUPPORT_LEVELS.has(location.supportLevel)) {
    throw repositoryError(sourceId, 'has an unknown location support level')
  }
}

const validateKey = (sourceId: string, key: RepositoryKey): void => {
  requireRepositoryText(sourceId, 'key ID', key?.id)
  if (!SAFE_VENDOR_ID.test(key.id)) throw repositoryError(sourceId, 'key ID must be a safe lowercase ASCII slug')
  requireRepositoryHttps(sourceId, 'key URL', key.url)
  requireSafePath(sourceId, 'keyring path', key.keyringPath)
  if (typeof key.format !== 'string' || !KEY_FORMATS.has(key.format)) {
    throw repositoryError(sourceId, 'has an unknown key format')
  }
  requireFingerprints(sourceId, 'key fingerprints', key.fingerprints, true)
  requireClosedValues(sourceId, 'key release', key.releases, RELEASES)
}

export function auxiliaryTrustDestinationPath(file: AuxiliaryTrustFile): string {
  if (!SAFE_VENDOR_ID.test(file.id)) {
    throw new Error(`Auxiliary trust file "${file.id}" must use a safe lowercase ASCII ID.`)
  }
  if (typeof file.destination !== 'string' || !AUXILIARY_DESTINATIONS.has(file.destination)) {
    throw new Error(`Unknown auxiliary trust destination: ${String(file.destination)}.`)
  }
  const destination = AUXILIARY_DESTINATION_PATHS[file.id]
  if (destination === undefined || file.destination !== destination.destination) {
    throw new Error(`Auxiliary trust file "${file.id}" does not match its closed destination.`)
  }
  return destination.path
}

const validateAuxiliaryTrustFile = (sourceId: string, file: AuxiliaryTrustFile): void => {
  requireRepositoryText(sourceId, 'auxiliary trust file ID', file?.id)
  if (!SAFE_VENDOR_ID.test(file.id)) throw repositoryError(sourceId, 'auxiliary trust file ID must be a safe lowercase ASCII slug')
  requireRepositoryHttps(sourceId, 'auxiliary trust file URL', file.url)
  if (typeof file.destination !== 'string' || !AUXILIARY_DESTINATIONS.has(file.destination)) {
    throw repositoryError(sourceId, 'has an unknown auxiliary trust destination')
  }
  auxiliaryTrustDestinationPath(file)
  requireRepositoryText(sourceId, 'auxiliary trust file media type', file.mediaType)
  if (file.fingerprint !== undefined) requireFingerprints(sourceId, 'auxiliary trust file fingerprint', [file.fingerprint], false)
}

const validateSource = (source: RepositorySource, keyrings: Map<string, string>): void => {
  const sourceId = valueId(source)
  requireRepositoryText(sourceId, 'id', source?.id)
  if (!SAFE_VENDOR_ID.test(source.id)) throw repositoryError(sourceId, 'ID must be a safe lowercase ASCII slug')
  requireRepositoryText(sourceId, 'name', source.name)
  requireRepositoryHttps(sourceId, 'documentation URL', source.documentationUrl)
  if (source.verifiedAt !== '2026-08-29' && source.verifiedAt !== '2026-12-31' && source.verifiedAt !== '2027-01-02') throw repositoryError(sourceId, 'must use a catalog verification date')
  if (!Array.isArray(source.locations) || source.locations.length === 0) throw repositoryError(sourceId, 'must define at least one location')
  source.locations.forEach((location) => validateLocation(sourceId, location))
  if (!Array.isArray(source.keys) || source.keys.length === 0) throw repositoryError(sourceId, 'must define at least one key')
  const keyIds = new Set<string>()
  for (const key of source.keys) {
    validateKey(sourceId, key)
    if (keyIds.has(key.id)) throw repositoryError(sourceId, `has a duplicate key ID: ${key.id}`)
    keyIds.add(key.id)
    const definition = JSON.stringify({ url: key.url, format: key.format, fingerprints: key.fingerprints, releases: key.releases })
    const existing = keyrings.get(key.keyringPath)
    if (existing !== undefined && existing !== definition) throw repositoryError(sourceId, 'has a conflicting keyring definition')
    keyrings.set(key.keyringPath, definition)
  }
  const locationReleases = new Set(source.locations.flatMap((location) => location.releases))
  for (const release of locationReleases) {
    if (!source.keys.some((key) => key.releases.includes(release))) {
      throw repositoryError(sourceId, `is missing a key for release ${release}`)
    }
  }
  if (!Array.isArray(source.auxiliaryTrustFiles)) throw repositoryError(sourceId, 'auxiliary trust files must be an array')
  const auxiliaryIds = new Set<string>()
  for (const file of source.auxiliaryTrustFiles) {
    validateAuxiliaryTrustFile(sourceId, file)
    if (auxiliaryIds.has(file.id)) throw repositoryError(sourceId, `has a duplicate auxiliary trust file ID: ${file.id}`)
    auxiliaryIds.add(file.id)
  }
  if (!Array.isArray(source.preferenceFiles)) throw repositoryError(sourceId, 'preference files must be an array')
  const preferenceIds = new Set<string>()
  for (const file of source.preferenceFiles) {
    requireRepositoryText(sourceId, 'preference file ID', file?.id)
    if (!SAFE_VENDOR_ID.test(file.id)) throw repositoryError(sourceId, 'preference file ID must be a safe lowercase ASCII slug')
    requireRepositoryText(sourceId, 'preference file content', file.content)
    if (preferenceIds.has(file.id)) throw repositoryError(sourceId, `has a duplicate preference file ID: ${file.id}`)
    preferenceIds.add(file.id)
  }
  if (!Array.isArray(source.warnings) || source.warnings.some((warning) => typeof warning !== 'string' || warning.trim() === '')) {
    throw repositoryError(sourceId, 'warnings must be an array of non-empty keys')
  }
}

const validateProduct = (product: VendorProduct, sourceIds: ReadonlySet<string>, sources: ReadonlyMap<string, RepositorySource>): void => {
  const productId = valueId(product)
  requireProductText(productId, 'id', product?.id)
  if (!SAFE_VENDOR_ID.test(product.id)) throw productError(productId, 'ID must be a safe lowercase ASCII slug')
  requireProductText(productId, 'name', product.name)
  if (typeof product.category !== 'string' || !CATEGORIES.has(product.category)) throw productError(productId, 'has an unknown category')
  if (typeof product.icon !== 'string' || !isVendorMdiIcon(product.icon)) throw productError(productId, 'has an unknown Material Design icon')
  if (!Array.isArray(product.packages) || product.packages.length === 0) {
    throw productError(productId, 'must define at least one package')
  }
  if (product.packages.some((packageName) => typeof packageName !== 'string' || !SAFE_DEBIAN_PACKAGE.test(packageName))) {
    throw productError(productId, 'package names must use safe Debian syntax')
  }
  if (new Set(product.packages).size !== product.packages.length) throw productError(productId, 'has a duplicate package')
  const releases = requireClosedValuesForProduct(productId, 'release', product.supportedReleases, RELEASES)
  const architectures = requireClosedValuesForProduct(productId, 'architecture', product.supportedArchitectures, ARCHITECTURES)
  if (typeof product.supportLevel !== 'string' || !SUPPORT_LEVELS.has(product.supportLevel)) throw productError(productId, 'has an unknown support level')
  if (typeof product.provenance !== 'string' || !PROVENANCE.has(product.provenance)) throw productError(productId, 'has an unknown provenance')
  if (typeof product.securityCritical !== 'boolean') throw productError(productId, 'must declare whether it is security critical')
  if (!Array.isArray(product.warningKeys) || product.warningKeys.some((warning) => typeof warning !== 'string' || warning.trim() === '')) {
    throw productError(productId, 'warning keys must be an array of non-empty keys')
  }
  const sourceId = requireProductText(productId, 'source ID', product.sourceId)
  if (!sourceIds.has(sourceId)) throw productError(productId, `references unknown source "${sourceId}"`)
  const source = sources.get(sourceId)
  if (!source) throw productError(productId, `references unknown source "${sourceId}"`)
  for (const release of releases) {
    for (const architecture of architectures) {
      if (!source.locations.some((location) => location.releases.includes(release as never) && location.architectures.includes(architecture as never))) {
        throw productError(productId, `source "${source.id}" is missing a location for ${release}/${architecture}`)
      }
    }
  }
  if (product.provenance === 'community-endorsed' && product.securityCritical) {
    throw productError(productId, 'community-endorsed products cannot be security critical')
  }
}

const requireClosedValuesForProduct = (
  productId: string,
  field: string,
  values: unknown,
  allowed: ReadonlySet<string>,
): readonly string[] => {
  if (!Array.isArray(values) || values.length === 0) throw productError(productId, `must define at least one ${field}`)
  const seen = new Set<string>()
  for (const value of values) {
    if (typeof value !== 'string' || !allowed.has(value)) throw productError(productId, `has an unknown ${field}: ${String(value)}`)
    if (seen.has(value)) throw productError(productId, `has a duplicate ${field}: ${value}`)
    seen.add(value)
  }
  return values
}

export function validateRepositoryCatalog(sources: readonly RepositorySource[], products: readonly VendorProduct[]): void {
  if (!Array.isArray(sources)) throw new Error('Repository catalog sources must be an array.')
  if (!Array.isArray(products)) throw new Error('Repository catalog products must be an array.')
  const sourceIds = new Set<string>()
  const sourceById = new Map<string, RepositorySource>()
  const keyrings = new Map<string, string>()
  for (const source of sources) {
    const sourceId = valueId(source)
    if (sourceIds.has(sourceId)) throw repositoryError(sourceId, 'has a duplicate ID')
    validateSource(source, keyrings)
    sourceIds.add(source.id)
    sourceById.set(source.id, source)
  }
  const productIds = new Set<string>()
  const productsBySource = new Set<string>()
  for (const product of products) {
    const productId = valueId(product)
    if (productIds.has(productId)) throw productError(productId, 'has a duplicate ID')
    validateProduct(product, sourceIds, sourceById)
    productIds.add(product.id)
    productsBySource.add(product.sourceId)
  }
  for (const sourceId of sourceIds) {
    if (!productsBySource.has(sourceId)) throw repositoryError(sourceId, 'does not have a selectable product')
  }
}
