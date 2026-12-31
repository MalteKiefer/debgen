export const fill = (template: string, values: Readonly<Record<string, string | number>>): string => (
  template.replace(/\{(\w+)\}/gu, (match, name: string) => Object.hasOwn(values, name) ? String(values[name]) : match)
)

// Catalog ids are kebab-case while the message catalogs use camelCase keys.
export const camelKey = (value: string): string => value.replace(/-(\w)/gu, (_, letter: string) => letter.toUpperCase())

export const compareCodePoints = (left: string, right: string): number => left < right ? -1 : left > right ? 1 : 0

/** Catalog categories ordered by their localized name, products by name. */
export const categoryGroups = <T extends { readonly name: string, readonly category: string }>(
  products: readonly T[],
  labels: Readonly<Record<string, string>>,
  locale: string,
): { category: string, title: string, products: T[] }[] => {
  const { compare } = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })
  const groups = new Map<string, T[]>()
  for (const product of [...products].sort((left, right) => compare(left.name, right.name))) {
    groups.set(product.category, [...groups.get(product.category) ?? [], product])
  }
  return [...groups]
    .map(([category, rows]) => ({ category, title: labels[camelKey(category)] ?? category, products: rows }))
    .sort((left, right) => compare(left.title, right.title))
}

export const tileStyle = (name: string): string => {
  const hue = [...name].reduce((sum, character) => sum + character.charCodeAt(0) * 7, 0) % 360
  return `background:hsl(${hue} 45% 42%)`
}
