import { access, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { SUPPORTED_PRODUCTS } from '../src/features/vendors/eol'
import { getVendorCompatibility } from '../src/features/vendors/compatibility'
import type { SystemArchitecture } from '../src/features/vendors/model'
import { categoryMessageKey } from '../src/features/vendors/presentation'
import { SUPPORTED_SOURCES } from '../src/features/vendors/eol'
import { RELEASES } from '../src/features/sources/releases'
import { assertManifestUrlsExist, generateApi, resolveManifestUrl } from './generate-api'

const outputRoots: string[] = []
const apiArchitectures: readonly SystemArchitecture[] = ['amd64', 'arm64', 'armhf', 'i386']

afterEach(async () => {
  await Promise.all(outputRoots.splice(0).map((outputRoot) => rm(outputRoot, { force: true, recursive: true })))
})

async function readFileTree(root: string, relativeDirectory = ''): Promise<Record<string, string>> {
  const entries = await readdir(join(root, relativeDirectory), { withFileTypes: true })
  const tree: Record<string, string> = {}
  for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name, 'en'))) {
    const relativePath = join(relativeDirectory, entry.name)
    if (entry.isDirectory()) Object.assign(tree, await readFileTree(root, relativePath))
    else tree[relativePath.replaceAll('\\', '/')] = await readFile(join(root, relativePath), 'utf8')
  }
  return tree
}

const trixieSources = `Types: deb
URIs: https://deb.debian.org/debian
Suites: trixie trixie-updates
Components: main non-free-firmware
Signed-By: /usr/share/keyrings/debian-archive-keyring.pgp

Types: deb
URIs: https://security.debian.org/debian-security
Suites: trixie-security
Components: main non-free-firmware
Signed-By: /usr/share/keyrings/debian-archive-keyring.pgp
`

const bookwormSources = `Types: deb
URIs: https://deb.debian.org/debian
Suites: bookworm bookworm-updates
Components: main non-free-firmware
Signed-By: /usr/share/keyrings/debian-archive-keyring.gpg

Types: deb
URIs: https://security.debian.org/debian-security
Suites: bookworm-security
Components: main non-free-firmware
Signed-By: /usr/share/keyrings/debian-archive-keyring.gpg
`

const bullseyeSources = `Types: deb
URIs: https://deb.debian.org/debian
Suites: bullseye bullseye-updates
Components: main
Signed-By: /usr/share/keyrings/debian-archive-keyring.gpg

Types: deb
URIs: https://security.debian.org/debian-security
Suites: bullseye-security
Components: main
Signed-By: /usr/share/keyrings/debian-archive-keyring.gpg
`

const forkySources = `Types: deb
URIs: https://deb.debian.org/debian
Suites: forky
Components: main non-free-firmware
Signed-By: /usr/share/keyrings/debian-archive-keyring.pgp
`

const sidSources = `Types: deb
URIs: https://deb.debian.org/debian
Suites: sid
Components: main non-free-firmware
Signed-By: /usr/share/keyrings/debian-archive-keyring.pgp
`

const bookwormList = `deb [signed-by=/usr/share/keyrings/debian-archive-keyring.gpg] https://deb.debian.org/debian bookworm main non-free-firmware
deb [signed-by=/usr/share/keyrings/debian-archive-keyring.gpg] https://security.debian.org/debian-security bookworm-security main non-free-firmware
deb [signed-by=/usr/share/keyrings/debian-archive-keyring.gpg] https://deb.debian.org/debian bookworm-updates main non-free-firmware
`

const bullseyeList = `deb [signed-by=/usr/share/keyrings/debian-archive-keyring.gpg] https://deb.debian.org/debian bullseye main
deb [signed-by=/usr/share/keyrings/debian-archive-keyring.gpg] https://security.debian.org/debian-security bullseye-security main
deb [signed-by=/usr/share/keyrings/debian-archive-keyring.gpg] https://deb.debian.org/debian bullseye-updates main
`

const expectedFiles = {
  'bookworm/debian.list': bookwormList,
  'bookworm/debian.sources': bookwormSources,
  'bullseye/debian.list': bullseyeList,
  'bullseye/debian.sources': bullseyeSources,
  'forky/debian.sources': forkySources,
  'sid/debian.sources': sidSources,
  'trixie/debian.sources': trixieSources,
} as const

const expectedProfileFiles = {
  bookworm: ['debian.list', 'debian.sources'],
  bullseye: ['debian.list', 'debian.sources'],
  forky: ['debian.sources'],
  sid: ['debian.sources'],
  trixie: ['debian.sources'],
} as const

describe('versioned static API generation', () => {
  it('accepts only URLs that resolve exactly beneath their manifest directory', () => {
    const manifestUrl = 'https://maltekiefer.github.io/debgen/api/v1/vendors.json'

    expect(resolveManifestUrl('vendors/brave-browser/trixie/amd64/brave-browser.sources', manifestUrl).href)
      .toBe('https://maltekiefer.github.io/debgen/api/v1/vendors/brave-browser/trixie/amd64/brave-browser.sources')
    for (const unsafeUrl of [
      '/api/v1/vendors/brave-browser/trixie/amd64/brave-browser.sources',
      '../releases.json',
      'vendors/brave-browser#fragment',
      'vendors/brave-browser?query=value',
      'vendors/brave-browser%2fsources',
      'vendors\\brave-browser',
      'https://example.invalid/api/v1/vendors/brave-browser',
    ]) {
      expect(() => resolveManifestUrl(unsafeUrl, manifestUrl)).toThrow(/manifest url/i)
    }
  })

  it('recursively rejects unsafe manifest URLs at any nesting depth', async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), 'debgen-api-'))
    outputRoots.push(outputRoot)

    await expect(assertManifestUrlsExist(
      outputRoot,
      'https://maltekiefer.github.io/debgen/api/v1/sources.json',
      { compatibility: [{ source: { url: '../outside.sources' } }] },
    )).rejects.toThrow(/manifest url/i)
  })

  it('writes the exact canonical profiles and manifest', async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), 'debgen-api-'))
    outputRoots.push(outputRoot)

    await generateApi(outputRoot)

    const generatedProfileFiles = Object.fromEntries(await Promise.all(Object.keys(expectedProfileFiles).map(async (codename) => [
      codename,
      (await readdir(join(outputRoot, codename))).sort(),
    ])))
    const manifestText = await readFile(join(outputRoot, 'releases.json'), 'utf8')
    const manifest = JSON.parse(manifestText) as Array<{
      codename: string
      status: string
      formats: string[]
      files: Array<{ format: string, filename: string, url: string }>
    }>
    const fileMap = Object.fromEntries(await Promise.all(Object.keys(expectedFiles).map(async (relativePath) => [
      relativePath,
      await readFile(join(outputRoot, relativePath), 'utf8'),
    ])))

    expect((await readdir(outputRoot)).sort()).toEqual([
      'bookworm',
      'bullseye',
      'catalog.json',
      'forky',
      'releases.json',
      'sid',
      'sources',
      'sources.json',
      'trixie',
      'vendors',
      'vendors.json',
    ])
    expect(generatedProfileFiles).toEqual(expectedProfileFiles)
    expect(manifestText).toMatch(/[^\n]\n$/)
    expect(manifest).toEqual([
      {
        codename: 'bookworm',
        status: 'oldstable / LTS',
        formats: ['deb822', 'legacy'],
        files: [
          { format: 'deb822', filename: 'debian.sources', url: 'bookworm/debian.sources' },
          { format: 'legacy', filename: 'debian.list', url: 'bookworm/debian.list' },
        ],
      },
      {
        codename: 'bullseye',
        status: 'oldoldstable / EOL',
        formats: ['deb822', 'legacy'],
        files: [
          { format: 'deb822', filename: 'debian.sources', url: 'bullseye/debian.sources' },
          { format: 'legacy', filename: 'debian.list', url: 'bullseye/debian.list' },
        ],
      },
      {
        codename: 'forky',
        status: 'testing',
        formats: ['deb822'],
        files: [
          { format: 'deb822', filename: 'debian.sources', url: 'forky/debian.sources' },
        ],
      },
      {
        codename: 'sid',
        status: 'unstable',
        formats: ['deb822'],
        files: [
          { format: 'deb822', filename: 'debian.sources', url: 'sid/debian.sources' },
        ],
      },
      {
        codename: 'trixie',
        status: 'stable',
        formats: ['deb822'],
        files: [
          { format: 'deb822', filename: 'debian.sources', url: 'trixie/debian.sources' },
        ],
      },
    ])
    const manifestUrl = 'https://maltekiefer.github.io/debgen/api/v1/releases.json'
    expect(manifest.flatMap((release) => release.files.map((file) => new URL(file.url, manifestUrl).href))).toEqual([
      'https://maltekiefer.github.io/debgen/api/v1/bookworm/debian.sources',
      'https://maltekiefer.github.io/debgen/api/v1/bookworm/debian.list',
      'https://maltekiefer.github.io/debgen/api/v1/bullseye/debian.sources',
      'https://maltekiefer.github.io/debgen/api/v1/bullseye/debian.list',
      'https://maltekiefer.github.io/debgen/api/v1/forky/debian.sources',
      'https://maltekiefer.github.io/debgen/api/v1/sid/debian.sources',
      'https://maltekiefer.github.io/debgen/api/v1/trixie/debian.sources',
    ])
    expect(fileMap).toEqual(expectedFiles)
    const bullseyeProfiles = Object.entries(fileMap)
      .filter(([relativePath]) => relativePath.startsWith('bullseye/'))
      .map(([, content]) => content)
      .join('\n')
    expect(bullseyeProfiles).not.toContain('non-free-firmware')
    expect(bullseyeProfiles).not.toContain('bullseye-backports')
    expect(Object.values(fileMap).join('\n')).not.toMatch(/-backports/)
    expect({ manifest, fileMap }).toMatchSnapshot()
  }, 15_000)

  it('publishes deterministic compatible vendor resources with resolvable manifest URLs', async () => {
    const firstOutputRoot = await mkdtemp(join(tmpdir(), 'debgen-api-'))
    const secondOutputRoot = await mkdtemp(join(tmpdir(), 'debgen-api-'))
    outputRoots.push(firstOutputRoot, secondOutputRoot)

    await generateApi(firstOutputRoot)
    await generateApi(secondOutputRoot)

    const [catalogText, releasesText, sourcesText, vendorsText] = await Promise.all([
      readFile(join(firstOutputRoot, 'catalog.json'), 'utf8'),
      readFile(join(firstOutputRoot, 'releases.json'), 'utf8'),
      readFile(join(firstOutputRoot, 'sources.json'), 'utf8'),
      readFile(join(firstOutputRoot, 'vendors.json'), 'utf8'),
    ])
    const catalog = JSON.parse(catalogText) as {
      debian: { url: string }
      sources: { url: string }
      vendors: { url: string }
    }
    const releases = JSON.parse(releasesText) as Array<{ files: Array<{ url: string }> }>
    const sources = JSON.parse(sourcesText) as Array<{
      id: string
      name: string
      documentationUrl: string
      verifiedAt: string
      productIds: string[]
      warnings: string[]
      locations: typeof SUPPORTED_SOURCES[number]['locations']
      keys: typeof SUPPORTED_SOURCES[number]['keys']
      auxiliaryTrustFiles: typeof SUPPORTED_SOURCES[number]['auxiliaryTrustFiles']
      preferenceFiles: typeof SUPPORTED_SOURCES[number]['preferenceFiles']
      compatibility: Array<{
        release: string
        architecture: string
        productIds: string[]
        source: { url: string }
        preferences: Array<{ filename: string, url: string }>
        install: { url: string }
      }>
    }>
    const vendors = JSON.parse(vendorsText) as Array<{
      id: string
      name: string
      category: string
      sourceId: string
      packages: string[]
      documentationUrl: string
      verifiedAt: string
      presentationKeys: { category: string, provenance: string, warnings: string[] }
      compatibility: Array<{ release: string, architecture: string, source: { url: string }, install: { url: string } }>
    }>
    const manifestUrls = [
      catalog.debian.url,
      catalog.sources.url,
      catalog.vendors.url,
      ...releases.flatMap((release) => release.files.map((file) => file.url)),
      ...sources.flatMap((source) => source.compatibility.flatMap((combination) => [
        combination.source.url,
        ...combination.preferences.map((preference) => preference.url),
        combination.install.url,
      ])),
      ...vendors.flatMap((vendor) => vendor.compatibility.flatMap((combination) => (
        'source' in combination ? [combination.source.url, combination.install.url] : []
      ))),
    ]

    expect(catalog).toEqual({
      debian: { url: 'releases.json' },
      sources: { url: 'sources.json' },
      vendors: { url: 'vendors.json' },
    })
    expect(sources.map((source) => source.id)).toEqual(SUPPORTED_SOURCES.map((source) => source.id).sort())
    for (const repositorySource of SUPPORTED_SOURCES) {
      const entry = sources.find((source) => source.id === repositorySource.id)
      const products = SUPPORTED_PRODUCTS
        .filter((product) => product.sourceId === repositorySource.id)
        .sort((left, right) => left.id.localeCompare(right.id, 'en'))
      expect(entry).toMatchObject({
        id: repositorySource.id,
        name: repositorySource.name,
        documentationUrl: repositorySource.documentationUrl,
        verifiedAt: repositorySource.verifiedAt,
        productIds: products.map((product) => product.id),
        warnings: [...repositorySource.warnings],
        locations: repositorySource.locations,
        keys: repositorySource.keys,
        auxiliaryTrustFiles: repositorySource.auxiliaryTrustFiles,
        preferenceFiles: repositorySource.preferenceFiles,
      })

      for (const release of [...RELEASES].map(({ codename }) => codename).sort()) {
        for (const architecture of [...apiArchitectures].sort()) {
          const compatibleProducts = products.filter((product) => (
            getVendorCompatibility(product, release, architecture).compatible
          ))
          const combination = entry?.compatibility.find((candidate) => (
            candidate.release === release && candidate.architecture === architecture
          ))
          const directory = `sources/${repositorySource.id}/${release}/${architecture}`
          const sourceUrl = `${directory}/${repositorySource.id}.sources`

          if (compatibleProducts.length === 0) {
            expect(combination).toBeUndefined()
            await expect(access(join(firstOutputRoot, sourceUrl))).rejects.toThrow()
            continue
          }

          expect(combination).toEqual({
            release,
            architecture,
            productIds: compatibleProducts.map((product) => product.id),
            source: { url: sourceUrl },
            preferences: repositorySource.preferenceFiles.map((preference) => ({
              filename: `${preference.id}.pref`,
              url: `${directory}/${preference.id}.pref`,
            })),
            install: { url: `${directory}/install.sh` },
          })
          const canonicalContent = await readFile(join(firstOutputRoot, sourceUrl), 'utf8')
          for (const product of compatibleProducts) {
            await expect(readFile(join(
              firstOutputRoot,
              `vendors/${product.id}/${release}/${architecture}/${product.id}.sources`,
            ), 'utf8')).resolves.toBe(canonicalContent)
          }
        }
      }
    }
    const mullvadRepositoryInstall = await readFile(
      join(firstOutputRoot, 'sources/mullvad/trixie/amd64/install.sh'),
      'utf8',
    )
    expect(mullvadRepositoryInstall).not.toContain("apt-get install -y 'mullvad-vpn'")
    expect(mullvadRepositoryInstall).not.toContain("apt-get install -y 'mullvad-browser'")
    await expect(access(join(
      firstOutputRoot,
      'sources/nginx-stable/trixie/amd64/nginx.pref',
    ))).resolves.toBeUndefined()
    await expect(readFile(
      join(firstOutputRoot, 'sources/onepassword/trixie/amd64/install.sh'),
      'utf8',
    )).resolves.toMatch(/\/etc\/debsig\/policies\/.+\/1password\.pol[\s\S]+\/usr\/share\/debsig\/keyrings\/.+\/debsig\.gpg/)
    const repositoryProducts = SUPPORTED_PRODUCTS
    expect(vendors.map((vendor) => vendor.id)).toEqual([...vendors.map((vendor) => vendor.id)].sort())
    expect(vendors.map((vendor) => vendor.id)).toEqual(SUPPORTED_PRODUCTS.map((product) => product.id).sort())
    expect(SUPPORTED_PRODUCTS.every((product) => typeof product.sourceId === 'string')).toBe(true)
    expect(vendors.every((vendor) => typeof vendor.sourceId === 'string' && typeof vendor.documentationUrl === 'string')).toBe(true)
    for (const product of repositoryProducts) {
      const entry = vendors.find((vendor) => vendor.id === product.id)
      expect(entry).toMatchObject({
        sourceId: product.sourceId,
        packages: [...product.packages],
        presentationKeys: {
          category: categoryMessageKey(product.category),
          provenance: `vendor.origins.${product.provenance === 'community-endorsed'
            ? 'communityEndorsed'
            : product.provenance}`,
          warnings: product.warningKeys.map((warning) => `warnings.${warning}`),
        },
      })
      for (const release of RELEASES) {
        for (const architecture of apiArchitectures) {
          const compatible = getVendorCompatibility(product, release.codename, architecture).compatible
          const sourceUrl = `vendors/${product.id}/${release.codename}/${architecture}/${product.id}.sources`
          const installUrl = `vendors/${product.id}/${release.codename}/${architecture}/install.sh`
          const combination = entry?.compatibility.find((candidate) => (
            candidate.release === release.codename && candidate.architecture === architecture
          ))

          if (compatible) {
            expect(combination).toEqual({
              release: release.codename,
              architecture,
              source: { url: sourceUrl },
              install: { url: installUrl },
            })
            await expect(access(join(firstOutputRoot, sourceUrl))).resolves.toBeUndefined()
            await expect(access(join(firstOutputRoot, installUrl))).resolves.toBeUndefined()
          } else {
            expect(combination).toBeUndefined()
            await expect(access(join(firstOutputRoot, sourceUrl))).rejects.toThrow()
            await expect(access(join(firstOutputRoot, installUrl))).rejects.toThrow()
          }
        }
      }
    }
    expect(vendors.find((vendor) => vendor.id === 'brave-browser')).toMatchObject({
      documentationUrl: 'https://brave.com/linux/',
      verifiedAt: '2026-08-29',
      compatibility: expect.arrayContaining([
        {
          release: 'trixie',
          architecture: 'amd64',
          source: { url: 'vendors/brave-browser/trixie/amd64/brave-browser.sources' },
          install: { url: 'vendors/brave-browser/trixie/amd64/install.sh' },
        },
      ]),
    })
    expect(vendors.find((vendor) => vendor.id === 'mozilla-firefox')).toMatchObject({
      compatibility: expect.arrayContaining([
        {
          release: 'bookworm',
          architecture: 'arm64',
          source: { url: 'vendors/mozilla-firefox/bookworm/arm64/mozilla-firefox.sources' },
          install: { url: 'vendors/mozilla-firefox/bookworm/arm64/install.sh' },
        },
      ]),
    })
    expect(vendors.find((vendor) => vendor.id === 'mullvad-vpn')).toMatchObject({
      compatibility: expect.arrayContaining([
        {
          release: 'sid',
          architecture: 'amd64',
          source: { url: 'vendors/mullvad-vpn/sid/amd64/mullvad-vpn.sources' },
          install: { url: 'vendors/mullvad-vpn/sid/amd64/install.sh' },
        },
      ]),
    })
    expect(vendors.find((vendor) => vendor.id === 'mozilla-firefox')?.compatibility)
      .not.toContainEqual(expect.objectContaining({ release: 'sid' }))
    expect(vendors.find((vendor) => vendor.id === 'mullvad-vpn')?.compatibility)
      .not.toContainEqual(expect.objectContaining({ release: 'bullseye' }))
    await expect(access(join(firstOutputRoot, 'vendors', 'mozilla-firefox', 'sid', 'amd64', 'mozilla-firefox.sources'))).rejects.toThrow()
    await expect(access(join(firstOutputRoot, 'vendors', 'mullvad-vpn', 'bullseye', 'amd64', 'mullvad-vpn.sources'))).rejects.toThrow()
    await Promise.all(manifestUrls.map((relativeUrl) => access(join(firstOutputRoot, relativeUrl))))
    await expect(readFile(join(firstOutputRoot, 'vendors', 'brave-browser', 'trixie', 'amd64', 'brave-browser.sources'), 'utf8')).resolves.toBe(`Types: deb
URIs: https://brave-browser-apt-release.s3.brave.com/
Suites: stable
Architectures: amd64
Components: main
Signed-By: /usr/share/keyrings/brave-browser-archive-keyring.gpg
`)
    await expect(readFile(join(firstOutputRoot, 'vendors', 'mozilla-firefox', 'bookworm', 'arm64', 'mozilla-firefox.sources'), 'utf8')).resolves.toBe(`Types: deb
URIs: https://packages.mozilla.org/apt
Suites: mozilla
Architectures: arm64
Components: main
Signed-By: /etc/apt/keyrings/packages.mozilla.org.asc
`)
    await expect(readFile(join(firstOutputRoot, 'vendors', 'mullvad-vpn', 'sid', 'amd64', 'mullvad-vpn.sources'), 'utf8')).resolves.toBe(`Types: deb
URIs: https://repository.mullvad.net/deb/stable
Suites: stable
Architectures: amd64
Components: main
Signed-By: /usr/share/keyrings/mullvad-keyring.asc
`)
    expect({
      catalog,
      representativeVendorEndpoints: vendors
        .filter((vendor) => ['brave-browser', 'mozilla-firefox', 'mullvad-vpn'].includes(vendor.id))
        .map((vendor) => ({ id: vendor.id, compatibility: vendor.compatibility })),
    }).toMatchSnapshot()
    expect(await readFileTree(secondOutputRoot)).toEqual(await readFileTree(firstOutputRoot))
  }, 120_000) // writes the whole API twice, so it grows with the catalog
})
