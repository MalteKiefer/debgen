import type { SitePage } from './model'
import { SITE_ORIGIN } from './routes'

export const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, character => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
})[character]!)

export const escapeJsonForHtml = (value: unknown): string => (JSON.stringify(value) ?? 'null')
  .replaceAll('<', '\\u003c')
  .replaceAll('>', '\\u003e')
  .replaceAll('&', '\\u0026')

export const renderDocument = (page: SitePage): string => {
  const alternates = page.alternates
    .map(({ lang, href }) => `<link rel="alternate" hreflang="${escapeHtml(lang)}" href="${escapeHtml(href)}">`)
    .join('\n')
  const structuredData = page.structuredData === undefined
    ? ''
    : `\n<script type="application/ld+json">${escapeJsonForHtml(page.structuredData)}</script>`
  const scripts = (page.scripts ?? ['/assets/site.js'])
    .map(script => `<script type="module" src="${escapeHtml(script)}" defer></script>`)
    .join('\n')

  return `<!doctype html>
<html lang="${escapeHtml(page.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(page.title)}</title>
<meta name="description" content="${escapeHtml(page.description)}">
<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="DebGen">
<meta property="og:title" content="${escapeHtml(page.title)}">
<meta property="og:description" content="${escapeHtml(page.description)}">
<meta property="og:url" content="${escapeHtml(page.canonical)}">
<meta property="og:image" content="${SITE_ORIGIN}/og.png">
<meta name="twitter:card" content="summary_large_image">${page.markdown === undefined ? '' : `
<link rel="alternate" type="text/markdown" href="${escapeHtml(page.markdown)}">`}
<link rel="canonical" href="${escapeHtml(page.canonical)}">
${alternates}
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="${escapeHtml(page.stylesheet ?? '/assets/site.css')}">${structuredData}
</head>
<body>
${page.body}
${scripts}
</body>
</html>`
}
