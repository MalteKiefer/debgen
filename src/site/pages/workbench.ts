import { SUPPORTED_LOCALES, type SupportedLocale } from '../../i18n/locales'
import type { SiteCopy } from '../locales'
import type { SitePage } from '../model'
import { escapeHtml } from '../render'
import { canonicalUrl, sitePath } from '../routes'
import { buildSeoMetadata, buildWebsiteJsonLd } from '../seo'

export interface WorkbenchPageContext {
  locale: SupportedLocale
  copy: SiteCopy
  workbenchHtml: string
  serializedState: string
  clientScript: string
  root?: boolean
}

export const renderWorkbenchPage = ({
  locale,
  copy,
  workbenchHtml,
  serializedState,
  clientScript,
  root = false,
}: WorkbenchPageContext): SitePage => {
  const path = root ? '/' : sitePath(locale)
  const structuredData = buildWebsiteJsonLd(locale, copy)
  const localizedMetadata = buildSeoMetadata({
    locale,
    title: copy.seo.workbenchTitle,
    description: copy.seo.workbenchDescription,
    structuredData: root ? { ...structuredData, url: canonicalUrl(path) } : structuredData,
  })
  const metadata = root
    ? {
        ...localizedMetadata,
        canonical: canonicalUrl(path),
        alternates: [
          ...SUPPORTED_LOCALES.map(supportedLocale => ({ lang: supportedLocale, href: canonicalUrl(sitePath(supportedLocale)) })),
          { lang: 'x-default', href: canonicalUrl(path) },
        ],
      }
    : localizedMetadata
  const body = `<a class="skip-link" href="#setup">${escapeHtml(copy.skipLink)}</a>
<noscript><p class="notice">${escapeHtml(copy.ui.meta.noScript)} <a href="/software/">Debian APT repositories for software</a></p></noscript>
<div id="workbench">${workbenchHtml}</div>
<script id="workbench-state" type="application/json">${serializedState}</script>`

  return { ...metadata, lang: locale, path, body, scripts: [clientScript] }
}
