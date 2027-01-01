import { RELEASES } from '../../features/sources/releases'

// Paths are files written by scripts/generate-api.ts; build-site.test.ts fetches one example of each.
const releases = RELEASES.map(release => release.codename)
const legacyReleases = RELEASES.filter(release => release.formats.includes('legacy')).map(release => release.codename)

const param = (name: string, example: string, values?: readonly string[]) => ({
  name,
  in: 'path',
  required: true,
  schema: { type: 'string', example, ...(values ? { enum: values } : {}) },
})

const get = (tag: string, summary: string, type: string, parameters: ReturnType<typeof param>[] = []) => ({
  get: {
    tags: [tag],
    summary,
    parameters,
    responses: {
      200: { description: 'The file', content: { [type]: { schema: { type: 'string' } } } },
      ...(parameters.length ? { 404: { description: 'No such file for this combination' } } : {}),
    },
  },
})

const json = 'application/json'
const text = 'text/plain'
const target = (release: string) => [
  param('release', release, releases),
  param('architecture', 'amd64', ['amd64', 'arm64', 'armhf', 'i386']),
]

export const OPENAPI = {
  openapi: '3.0.3',
  info: {
    title: 'DebGen API',
    version: '1',
    description: 'Static files. Take product and source URLs from vendors.json and sources.json instead of building them, and read a script before you run it.',
  },
  servers: [{ url: 'v1' }],
  paths: {
    '/catalog.json': get('Manifests', 'Links to the other manifests', json),
    '/releases.json': get('Manifests', 'Debian releases and their source files', json),
    '/vendors.json': get('Manifests', 'Products with their compatible files', json),
    '/sources.json': get('Manifests', 'Repositories with keys, warnings and compatible files', json),
    '/{release}/debian.sources': get('Debian', 'Official Debian sources, DEB822', text, [param('release', 'trixie', releases)]),
    '/{release}/debian.list': get('Debian', 'Official Debian sources, one-line format', text, [param('release', 'bookworm', legacyReleases)]),
    '/vendors/{product}/{release}/{architecture}/{product}.sources': get('Products', 'Repository of one product', text, [param('product', 'brave-browser'), ...target('trixie')]),
    '/vendors/{product}/{release}/{architecture}/install.sh': get('Products', 'Script that adds the repository and installs the product', text, [param('product', 'brave-browser'), ...target('trixie')]),
    '/sources/{source}/{release}/{architecture}/{source}.sources': get('Repositories', 'One repository', text, [param('source', 'mullvad'), ...target('trixie')]),
    '/sources/{source}/{release}/{architecture}/{preference}.pref': get('Repositories', 'APT pin, listed in sources.json where needed', text, [param('source', 'syncthing'), ...target('trixie'), param('preference', 'syncthing')]),
    '/sources/{source}/{release}/{architecture}/install.sh': get('Repositories', 'Script that adds the repository without installing packages', text, [param('source', 'mullvad'), ...target('trixie')]),
  },
}
