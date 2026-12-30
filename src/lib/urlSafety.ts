/**
 * Validates user-provided image URLs to allow only safe http(s) URLs
 * or local root-relative asset paths (/src/assets/... or /assets/...).
 * Blocks javascript:, data:, vbscript:, and malformed URLs.
 */
export function isSafeMediaUrl(rawUrl: string): boolean {
  const value = rawUrl.trim();
  if (!value || value.length > 2048) return false;
  if (value.startsWith('/')) {
    return !value.startsWith('//') && /^\/[a-zA-Z0-9/_\-.%]+$/.test(value);
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeSlug(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length >= 2 && slug.length <= 100;
}

export function formatDatePtBR(date = new Date()): string {
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function estimateReadTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 180));
  return `${minutes} min de leitura`;
}
