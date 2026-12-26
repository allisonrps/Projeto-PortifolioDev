import { resolveAudioUrl } from './audioCompressor';

const BLOCKED_TAGS = new Set([
  'SCRIPT',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'APPLET',
  'FORM',
  'META',
  'BASE',
  'LINK',
]);

export function escapeHtml(raw?: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function decodeHtmlEntitiesIfTags(str?: string | null): string {
  if (!str) return '';
  if (/&lt;\s*\/?\s*(div|p|span|br|h[1-6]|strong|b|em|i|u|ul|ol|li|table|tr|td|th|img|audio|source|hr|blockquote|font|code|pre)\b/i.test(str)) {
    if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
      const doc = new DOMParser().parseFromString(str, 'text/html');
      let decoded = doc.documentElement.textContent || str;
      if (/&lt;\s*\/?\s*(div|p|span|br|h[1-6]|strong|b|em|i|u|ul|ol|li|table|tr|td|th|img|audio|source|hr|blockquote|font|code|pre)\b/i.test(decoded)) {
        const doc2 = new DOMParser().parseFromString(decoded, 'text/html');
        decoded = doc2.documentElement.textContent || decoded;
      }
      return decoded;
    } else {
      return str
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&');
    }
  }
  return str;
}

export function sanitizeHtml(dirtyHtml?: string | null): string {
  if (!dirtyHtml) return '';

  const cleanInput = decodeHtmlEntitiesIfTags(dirtyHtml);

  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return cleanInput
      .replace(/<\s*(script|iframe|object|embed|applet|form|meta|base|link)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
      .replace(/<\s*\/?\s*(script|iframe|object|embed|applet|form|meta|base|link)\b[^>]*>/gi, '')
      .replace(/\s+on[a-z0-9_]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(cleanInput, 'text/html');

  const elements = Array.from(doc.body.querySelectorAll('*'));
  for (const el of elements) {
    if (BLOCKED_TAGS.has(el.tagName)) {
      el.remove();
      continue;
    }

    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();

      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
        continue;
      }

      if (
        (name === 'href' || name === 'src' || name === 'action' || name === 'formaction' || name === 'xlink:href') &&
        (val.startsWith('javascript:') || val.startsWith('vbscript:') || val.startsWith('data:text/html'))
      ) {
        el.removeAttribute(attr.name);
      }
    }

    // Garante que tags <audio> apontando para /api/public/audio/... funcionem tanto local quanto em produção (Vercel -> Railway)
    if (el.tagName === 'AUDIO' || el.tagName === 'SOURCE') {
      const rawSrc = el.getAttribute('src');
      if (rawSrc && rawSrc.includes('/api/public/audio/')) {
        const idx = rawSrc.indexOf('/api/public/audio/');
        const relativePath = rawSrc.slice(idx);
        const absUrl = resolveAudioUrl(relativePath);
        if (absUrl) {
          el.setAttribute('src', absUrl);
        }
      }
      if (el.tagName === 'AUDIO') {
        el.setAttribute('controls', '');
        if (!el.getAttribute('preload')) {
          el.setAttribute('preload', 'none');
        }
      }
    }
  }

  return doc.body.innerHTML;
}
