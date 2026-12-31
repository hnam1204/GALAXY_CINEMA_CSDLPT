export function normalizeDisplayName(raw: string): string {
  return raw
    .trim()
    .replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')
    .replace(/\s+/g, ' ');
}
