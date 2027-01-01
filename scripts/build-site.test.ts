import { access, mkdtemp, readFile, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it } from 'vitest'
import vue from '@vitejs/plugin-vue'
import { build as viteBuild } from 'vite'
import { buildSite } from './build-site'
import { SUPPORTED_PRODUCTS } from '../src/features/vendors/eol'
import { renderWorkbenchApp } from '../src/workbench/server'

const temporaryDirectories: string[] = []

const createTemporaryOutput = async (): Promise<string> => {
  const outputDir = await mkdtemp(join(tmpdir(), 'debgen-site-'))
  temporaryDirectories.push(outputDir)
  return outputDir
}

const prepareBundles = async (outputDir: string): Promise<void> => {
  await viteBuild({
    configFile: false,
    base: '/',
    plugins: [vue()],
    build: {
      outDir: outputDir,
      emptyOutDir: true,
      manifest: true,
      rollupOptions: { input: resolve('src/workbench/client.ts') },
    },
  })
  await viteBuild({
    configFile: false,
    plugins: [vue()],
    build: {
      outDir: join(outputDir, '.ssr'),
      emptyOutDir: true,
      ssr: resolve('src/workbench/server.ts'),
      rollupOptions: { output: { entryFileNames: 'server.js' } },
    },
  })
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map(directory => (
    rm(directory, { force: true, recursive: true })
  )))
})

describe('static site build', () => {
  it('publishes a crawlable page and Markdown twin per program', async () => {
    const outputDir = await createTemporaryOutput()
    await prepareBundles(outputDir)
    await buildSite({ outputDir, baseUrl: 'https://debgen.org/', renderer: renderWorkbenchApp })
    const sitemap = await readFile(join(outputDir, 'sitemap.xml'), 'utf8')
    for (const { id } of SUPPORTED_PRODUCTS) {
      await access(join(outputDir, 'software', id, 'index.md'))
      expect(sitemap).toContain(`<loc>https://debgen.org/software/${id}/</loc>`)
    }
    const page = await readFile(join(outputDir, 'software', 'brave-browser', 'index.html'), 'utf8')
    expect(page).toContain('<h1>Install Brave Browser on Debian</h1>')
    expect(page).toContain('<link rel="canonical" href="https://debgen.org/software/brave-browser/">')
    expect(page).toContain('api/v1/vendors/brave-browser/trixie/amd64/install.sh')
    expect(page).toContain('Signed-By:')
    expect(page).not.toContain('<script type="module"')
    expect(await readFile(join(outputDir, 'llms.txt'), 'utf8')).toContain('https://debgen.org/software/brave-browser/index.md')
    expect(await readFile(join(outputDir, 'index.html'), 'utf8')).toContain('href="/software/"')
  }, 60_000)

  it('publishes the API docs with paths that match generated files', async () => {
    const outputDir = await createTemporaryOutput()
    await prepareBundles(outputDir)
    await buildSite({ outputDir, baseUrl: 'https://debgen.org/', renderer: renderWorkbenchApp })
    const spec = JSON.parse(await readFile(join(outputDir, 'api', 'openapi.json'), 'utf8')) as {
      paths: Record<string, { get: { parameters: { name: string, schema: { example: string } }[] } }>
    }
    for (const [template, { get }] of Object.entries(spec.paths)) {
      const path = get.parameters.reduce((url, { name, schema }) => url.replaceAll(`{${name}}`, schema.example), template)
      await expect(access(join(outputDir, 'api', 'v1', path)), path).resolves.toBeUndefined()
    }
    for (const file of ['index.html', 'init.js', 'swagger-ui.css', 'swagger-ui-bundle.js', 'LICENSE']) {
      await access(join(outputDir, 'api', file))
    }
    expect(await readFile(join(outputDir, 'index.html'), 'utf8')).toContain('href="/api/"')
  }, 30_000)

  it('publishes the Structured Workbench at the project root', async () => {
    const outputDir = await createTemporaryOutput()
    await prepareBundles(outputDir)
    await buildSite({ outputDir, baseUrl: 'https://debgen.org/', renderer: renderWorkbenchApp })
    const html = await readFile(join(outputDir, 'index.html'), 'utf8')
    expect(html).toContain('<div id="workbench"><div class="split">')
    expect(html).toContain('<form id="setup"')
    expect(html).toContain('<script id="workbench-state" type="application/json">')
    expect(html).toMatch(/<script type="module" src="\/assets\/client-[^"]+\.js" defer><\/script>/u)
    expect(html).not.toContain('data-enhanced')
    expect(html).not.toContain('<div id="app"></div>')
    expect(html).not.toContain('/src/main.ts')
    expect(html).not.toMatch(/mdi-|materialdesignicons|class="v-/iu)
    expect(html).toContain('<link rel="canonical" href="https://debgen.org/">')
    expect(html).toContain('<link rel="alternate" hreflang="x-default" href="https://debgen.org/">')
    expect(html).toContain('"url":"https://debgen.org/"')
    expect(html).toContain('<nav aria-label="Select language">')
    expect(html).not.toMatch(/hreflang="[^"]+" lang="[^"]+" aria-current/u)
  }, 60_000)

  it('builds useful localized HTML and preserves the versioned API', async () => {
    const outputDir = await createTemporaryOutput()
    await prepareBundles(outputDir)

    const manifest = await buildSite({ outputDir, baseUrl: 'https://debgen.org/', renderer: renderWorkbenchApp })

    expect(await readFile(join(outputDir, 'en', 'index.html'), 'utf8')).toContain('<h1>')
    expect(await readFile(join(outputDir, 'de', 'index.html'), 'utf8')).toContain('System')
    expect(JSON.parse(await readFile(join(outputDir, 'api', 'v1', 'releases.json'), 'utf8'))).not.toHaveLength(0)
    expect(await readFile(join(outputDir, 'sitemap.xml'), 'utf8')).toContain('<loc>https://debgen.org/en/</loc>')
    expect(await readFile(join(outputDir, 'robots.txt'), 'utf8')).toBe(
      'User-agent: *\nAllow: /\nSitemap: https://debgen.org/sitemap.xml\n',
    )
    const rootHtml = await readFile(join(outputDir, 'index.html'), 'utf8')
    expect(rootHtml).toContain('<form id="setup"')
    expect(rootHtml).not.toContain('<div id="app"></div>')
    expect(rootHtml).toContain('<script type="module"')
    await expect(access(join(outputDir, '.ssr'))).rejects.toThrow()
    expect(manifest.locales).toHaveLength(10)
    expect(manifest.assets.filter(asset => asset.includes('font'))).toEqual([])
    await expect(access(join(outputDir, 'assets', 'site.css'))).resolves.toBeUndefined()

    await prepareBundles(outputDir)
    await buildSite({ outputDir, baseUrl: 'https://debgen.org/', renderer: renderWorkbenchApp })
    expect(await readFile(join(outputDir, 'index.html'), 'utf8')).toBe(rootHtml)
  }, 60_000)

  it('replaces the Vite application entry with a repository-relative static Workbench', async () => {
    const outputDir = await createTemporaryOutput()
    await prepareBundles(outputDir)

    const manifest = await buildSite({
      outputDir,
      baseUrl: 'https://maltekiefer.github.io/debgen/',
      renderer: renderWorkbenchApp,
    })

    const rootHtml = await readFile(join(outputDir, 'index.html'), 'utf8')
    const englishHtml = await readFile(join(outputDir, 'en', 'index.html'), 'utf8')
    expect(rootHtml).toContain('<form id="setup"')
    expect(rootHtml).not.toContain('<div id="app"></div>')
    expect(rootHtml).toMatch(/src="\/debgen\/assets\/client-[^"]+\.js"/u)
    expect(rootHtml).toContain('href="/debgen/en/"')
    expect(rootHtml).not.toBe(englishHtml)
    expect(rootHtml).toContain('<link rel="canonical" href="https://debgen.org/">')
    expect(rootHtml).toContain('<link rel="alternate" hreflang="x-default" href="https://debgen.org/">')
    expect(englishHtml).toContain('href="/debgen/assets/site.css"')
    expect(englishHtml).toContain('href="/debgen/api/v1/catalog.json"')
    expect(englishHtml).toContain('action="/debgen/en/"')
    expect(englishHtml).not.toContain('/debgen/debgen/')
    expect(englishHtml).toContain('<link rel="canonical" href="https://debgen.org/en/">')
    expect(manifest.basePath).toBe('/debgen/')

    await prepareBundles(outputDir)
    const repeatedManifest = await buildSite({
      outputDir,
      baseUrl: 'https://maltekiefer.github.io/debgen/',
      renderer: renderWorkbenchApp,
    })
    expect(await readFile(join(outputDir, 'index.html'), 'utf8')).toBe(rootHtml)
    expect(await readFile(join(outputDir, 'en', 'index.html'), 'utf8')).toBe(englishHtml)
    expect(repeatedManifest).toEqual(manifest)
  }, 60_000)
})
