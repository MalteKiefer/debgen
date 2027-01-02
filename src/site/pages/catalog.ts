// Static, script-free pages for search engines and AI crawlers: one per program,
// one per category, an index, and Markdown twins listed in llms.txt.
import { SUPPORTED_PRODUCTS } from '../../features/vendors/eol'
import { getVendorCompatibility } from '../../features/vendors/compatibility'
import { generateUpgradeCommands, generateVendorArtifacts } from '../../features/vendors/generate'
import type { SystemArchitecture, VendorCategory, VendorProduct } from '../../features/vendors/model'
import { categoryMessageKey } from '../../features/vendors/presentation'
import { getRepositorySource } from '../../features/vendors/sources'
import { websiteOf } from '../../features/vendors/websites'
import type { SiteCopy } from '../locales'
import type { SitePage } from '../model'
import { escapeHtml } from '../render'
import { canonicalUrl, SITE_ORIGIN } from '../routes'

const ARCHITECTURES: readonly SystemArchitecture[] = ['amd64', 'arm64', 'armhf', 'i386']

export interface CatalogDocument {
  /** Directory below the site root, without leading or trailing slash. */
  readonly directory: string
  readonly page: SitePage
  readonly markdown: string
  readonly lastModified?: string
}

const lookup = (group: object, key: string): string => (
  key.split('.').reduce<unknown>((value, part) => (value as Record<string, unknown> | undefined)?.[part], group) as string | undefined
) ?? key

const categoryName = (copy: SiteCopy, category: VendorCategory): string => (
  lookup(copy.ui.categories, categoryMessageKey(category).replace(/^categories\./u, ''))
)

const list = (values: readonly string[]): string => values.join(', ')

const productDirectory = (id: string): string => `software/${id}`
const categoryDirectory = (category: string): string => `software/category/${category}`

const page = (
  directory: string,
  title: string,
  description: string,
  body: string,
  trail: readonly (readonly [string, string])[],
  extra: readonly object[] = [],
): SitePage => {
  const path = `/${directory}/`
  const crumbs = [['DebGen', '/'], ...trail] as const
  return {
    lang: 'en',
    path,
    title,
    description,
    canonical: canonicalUrl(path),
    alternates: [],
    markdown: `${path}index.md`,
    stylesheet: '/assets/pages.css',
    scripts: [],
    structuredData: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: crumbs.map(([name, href], index) => ({ '@type': 'ListItem', position: index + 1, name, item: canonicalUrl(href) })),
        },
        ...extra,
      ],
    },
    body: `<header><a href="/">DebGen</a> <nav aria-label="Breadcrumb">${crumbs.slice(1).map(([name, href]) => `<a href="${escapeHtml(href)}">${escapeHtml(name)}</a>`).join(' / ')}</nav></header>
<main>
${body}
</main>
<footer><p><a href="/">Open the generator</a> · <a href="/software/">All software</a> · <a href="/api/">API</a> · <a href="https://github.com/MalteKiefer/debgen">Source</a> · <a href="https://pinlo.me/">Blog</a></p><p>DebGen is not affiliated with the Debian project or the listed vendors.</p></footer>`,
  }
}

const productDocument = (product: VendorProduct, copy: SiteCopy): CatalogDocument => {
  const source = getRepositorySource(product.sourceId)!
  const category = categoryName(copy, product.category)
  const warnings = [...new Set([...source.warnings, ...product.warningKeys])].map(key => lookup(copy.ui.warnings, key))
  const installs = product.supportedReleases.flatMap((release) => {
    const architecture = ARCHITECTURES.find(candidate => getVendorCompatibility(product, release, candidate).compatible)
    if (!architecture) return []
    const artifacts = generateVendorArtifacts({ release, architecture, productIds: [product.id] })
    const sources = artifacts.find(artifact => artifact.filename === `${product.id}.sources`)!.content.trimEnd()
    const url = `${SITE_ORIGIN}/api/v1/vendors/${product.id}/${release}/${architecture}/install.sh`
    const upgrade = generateUpgradeCommands({ release, architecture, productIds: [product.id] })
    return [{ release, architecture, sources, upgrade, commands: `curl -fsSLo install.sh ${url}\nless install.sh   # read it before running\nsudo bash install.sh` }]
  })
  // Key files can differ by release, so the removal covers all of them.
  const removal = [...new Set(installs.flatMap(install => install.upgrade.remove.split('\n').slice(0, -1)))]
  const upgrade = [
    ['Disable before a Debian release upgrade', installs[0]!.upgrade.disable],
    ['Enable again', installs[0]!.upgrade.enable],
    ['Remove the repository and its key', [...removal, 'sudo apt-get update'].join('\n')],
  ] as const
  const shared = SUPPORTED_PRODUCTS.filter(other => other.sourceId === product.sourceId && other.id !== product.id).length
  const upgradeNote = `Installed packages stay.${shared ? ` This repository also serves ${shared} other listed programs.` : ''} Some packages add their own source file in /etc/apt/sources.list.d/.`
  const releases = list(installs.map(install => install.release))
  const title = `Install ${product.name} on Debian (APT repository) | DebGen`
  const summary = `Install ${product.name} on Debian ${releases} from its APT repository: signing key, deb822 .sources file and install commands.`
  const facts: readonly (readonly [string, string])[] = [
    ['Packages', product.packages.join(' ')],
    ['Debian releases', releases],
    ['Architectures', list(product.supportedArchitectures)],
    ['Category', category],
    ['Source', product.provenance],
    ['Support', product.supportLevel],
    ['Last verified', source.verifiedAt],
  ]
  const related = SUPPORTED_PRODUCTS.filter(other => other.id !== product.id && (other.sourceId === product.sourceId && product.sourceId !== 'kiefer-networks' || other.packages.join() === product.packages.join()))
  const directory = productDirectory(product.id)

  const html = `<h1>Install ${escapeHtml(product.name)} on Debian</h1>
<p>${escapeHtml(summary)}</p>
<dl>${facts.map(([name, value]) => `<dt>${name}</dt><dd>${escapeHtml(value)}</dd>`).join('')}</dl>
${warnings.length ? `<h2>Before you install</h2><ul class="notes">${warnings.map(warning => `<li>${escapeHtml(warning)}</li>`).join('')}</ul>` : ''}
${installs.map(({ release, architecture, sources, commands }) => `<h2 id="${release}">${escapeHtml(product.name)} on Debian ${release}</h2>
<pre><code>${escapeHtml(commands)}</code></pre>
<p>The script adds the signing key and this source (${architecture}), then installs <code>${escapeHtml(product.packages.join(' '))}</code>.</p>
<pre><code>${escapeHtml(sources)}</code></pre>`).join('\n')}
<h2>Release upgrade and removal</h2>
<p>${escapeHtml(upgradeNote)}</p>
${upgrade.map(([name, command]) => `<h3>${name}</h3>\n<pre><code>${escapeHtml(command)}</code></pre>`).join('\n')}
<h2>Links</h2>
<ul><li><a href="${escapeHtml(websiteOf(product))}" rel="noopener">${escapeHtml(product.name)} website</a></li>${websiteOf(product) === source.documentationUrl ? '' : `<li><a href="${escapeHtml(source.documentationUrl)}" rel="noopener">Repository</a></li>`}<li><a href="/">Combine ${escapeHtml(product.name)} with other software in the generator</a></li></ul>
${related.length ? `<h2>Related</h2><ul>${related.map(other => `<li><a href="/${productDirectory(other.id)}/">${escapeHtml(other.name)}</a></li>`).join('')}</ul>` : ''}`

  const markdown = `# Install ${product.name} on Debian

${summary}

${facts.map(([name, value]) => `- ${name}: ${value}`).join('\n')}
${warnings.map(warning => `- Note: ${warning}`).join('\n')}

${installs.map(({ release, architecture, sources, commands }) => `## Debian ${release} (${architecture})\n\n\`\`\`sh\n${commands}\n\`\`\`\n\n\`\`\`\n${sources}\n\`\`\``).join('\n\n')}

## Release upgrade and removal

${upgradeNote}

${upgrade.map(([name, command]) => `### ${name}\n\n\`\`\`sh\n${command}\n\`\`\``).join('\n\n')}

Website: ${websiteOf(product)}
Repository documentation: ${source.documentationUrl}
`

  return {
    directory,
    markdown,
    lastModified: source.verifiedAt,
    page: page(directory, title, summary, html, [['Software', '/software/'], [category, `/${categoryDirectory(product.category)}/`], [product.name, `/${directory}/`]], [{
      '@type': 'SoftwareApplication',
      name: product.name,
      applicationCategory: category,
      operatingSystem: installs.map(install => `Debian ${install.release}`).join(', '),
      url: canonicalUrl(`/${directory}/`),
    }]),
  }
}

const listDocument = (directory: string, heading: string, intro: string, groups: readonly (readonly [string, readonly VendorProduct[]])[], trail: readonly (readonly [string, string])[]): CatalogDocument => {
  const products = groups.flatMap(([, members]) => members)
  return {
    directory,
    markdown: `# ${heading}\n\n${intro}\n\n${groups.map(([name, members]) => `## ${name}\n\n${members.map(product => `- [${product.name}](${SITE_ORIGIN}/${productDirectory(product.id)}/index.md): ${product.packages.join(' ')}`).join('\n')}`).join('\n\n')}\n`,
    page: page(directory, `${heading} | DebGen`, intro, `<h1>${escapeHtml(heading)}</h1>
<p>${escapeHtml(intro)}</p>
${groups.map(([name, members]) => `<h2>${escapeHtml(name)}</h2><ul class="grid">${members.map(product => `<li><a href="/${productDirectory(product.id)}/">${escapeHtml(product.name)}</a> <code>${escapeHtml(product.packages[0]!)}</code></li>`).join('')}</ul>`).join('\n')}`, trail, [{
      '@type': 'ItemList',
      numberOfItems: products.length,
      itemListElement: products.map((product, index) => ({ '@type': 'ListItem', position: index + 1, name: product.name, url: canonicalUrl(`/${productDirectory(product.id)}/`) })),
    }]),
  }
}

export const renderCatalogDocuments = (copy: SiteCopy): CatalogDocument[] => {
  const products = [...SUPPORTED_PRODUCTS].sort((left, right) => left.name.localeCompare(right.name, 'en'))
  const categories = [...new Set(products.map(product => product.category))]
    .map(category => [category, categoryName(copy, category), products.filter(product => product.category === category)] as const)
    .sort((left, right) => left[1].localeCompare(right[1], 'en'))

  return [
    listDocument('software', 'Debian APT repositories for software', `${products.length} programs with their APT repository, signing key and install commands for Debian.`, categories.map(([, name, members]) => [name, members]), [['Software', '/software/']]),
    ...categories.map(([category, name, members]) => listDocument(categoryDirectory(category), `${name}: Debian APT repositories`, `${members.length} programs in ${name} with their APT repository and install commands for Debian.`, [[name, members]], [['Software', '/software/'], [name, `/${categoryDirectory(category)}/`]])),
    ...products.map(product => productDocument(product, copy)),
  ]
}

export const renderLlmsTxt = (documents: readonly CatalogDocument[]): string => `# DebGen

> Debian APT source generator. For each program: the vendor's APT repository, its signing key, a deb822 .sources file and a reviewable install script.

- Program pages: ${SITE_ORIGIN}/software/<id>/ (Markdown: append index.md)
- All programs in one file: ${SITE_ORIGIN}/llms-full.txt
- JSON API: ${SITE_ORIGIN}/api/v1/vendors.json and ${SITE_ORIGIN}/api/v1/sources.json (OpenAPI: ${SITE_ORIGIN}/api/openapi.json)
- Take file URLs from the manifests, and read a script before running it.

${documents[0]!.markdown.replace(/^# .*\n\n/u, '')}`

export const PAGES_CSS = `:root{color-scheme:light dark}
body{margin:0 auto;max-width:52rem;padding:1rem;font:16px/1.6 system-ui,sans-serif}
header{display:flex;gap:1rem;flex-wrap:wrap}header>a{font-weight:700}
h1,h2{line-height:1.25}a{color:light-dark(#1a5fb4,#78aeed)}
pre{overflow-x:auto;padding:.75rem;border-radius:8px;background:light-dark(#f0f0f0,#303036)}
code{font-size:.9em}
dl{display:grid;grid-template-columns:max-content 1fr;gap:.25rem 1rem}dt{font-weight:600}dd{margin:0;overflow-wrap:anywhere}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(16rem,1fr));gap:.25rem 1rem;padding:0;list-style:none}
footer{margin-top:3rem;font-size:.9em;opacity:.8}
`
