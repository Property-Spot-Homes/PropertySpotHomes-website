/**
 * Zero-dependency HTML sanitizer safe for Cloudflare Workers / Edge and Node SSR.
 * Allows editorial blog markup while stripping active scripts, event handlers,
 * inline styles, and unsafe URI schemes (`javascript:`, `vbscript:`, `data:`).
 */

const ALLOWED_TAGS = new Set([
  'p', 'br', 'hr',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'strong', 'b', 'em', 'i', 'u', 's', 'del', 'mark', 'small', 'sub', 'sup',
  'ul', 'ol', 'li',
  'blockquote', 'pre', 'code',
  'a', 'img',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
  'figure', 'figcaption', 'div', 'span',
]);

const STRIP_BLOCK_TAGS =
  /<\s*(script|style|iframe|object|embed|svg|math|form|textarea|select|button|noscript|template)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;

const STRIP_UNCLOSED_DANGEROUS_TAGS =
  /<\s*\/?\s*(script|style|iframe|object|embed|svg|math|form|input|meta|link|base|frame|frameset|applet)[^>]*>/gi;

export function isSafeHtmlUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.replace(/[\u0000-\u0020\u007f]+/g, '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    );
  } catch {
    return false;
  }
}

function sanitizeAttributes(
  tag: string,
  rawAttrs: string,
  fallbackImageAlt?: string
): string {
  const attrs: string[] = [];
  const attrRegex = /([a-zA-Z0-9:-]+)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let match: RegExpExecArray | null;

  let hasTargetBlank = false;
  let hasImageSrc = false;
  let hasImageAlt = false;

  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    const name = match[1].toLowerCase();
    const val = (match[2] ?? match[3] ?? match[4] ?? '').trim();

    // Always strip event handlers & inline styles / dangerous attributes
    if (
      name.startsWith('on') ||
      name === 'style' ||
      name === 'srcdoc' ||
      name === 'formaction'
    ) {
      continue;
    }

    if (tag === 'a') {
      if (name === 'href') {
        if (isSafeHtmlUrl(val)) {
          attrs.push(`href="${val.replace(/"/g, '&quot;')}"`);
        }
      } else if (name === 'target' && (val === '_blank' || val === '_self')) {
        if (val === '_blank') hasTargetBlank = true;
        attrs.push(`target="${val}"`);
      } else if (name === 'title' && val) {
        attrs.push(`title="${val.replace(/"/g, '&quot;')}"`);
      }
      continue;
    }

    if (tag === 'img') {
      if (name === 'src' && isSafeHtmlUrl(val)) {
        hasImageSrc = true;
        attrs.push(`src="${val.replace(/"/g, '&quot;')}"`);
      } else if (name === 'alt') {
        hasImageAlt = true;
        attrs.push(`alt="${val.replace(/"/g, '&quot;')}"`);
      } else if (name === 'title' && val) {
        attrs.push(`title="${val.replace(/"/g, '&quot;')}"`);
      } else if ((name === 'width' || name === 'height') && /^\d{1,5}$/.test(val)) {
        attrs.push(`${name}="${val}"`);
      } else if (name === 'loading' && (val === 'lazy' || val === 'eager')) {
        attrs.push(`loading="${val}"`);
      }
      continue;
    }

    if ((tag === 'th' || tag === 'td') && (name === 'colspan' || name === 'rowspan')) {
      if (/^\d{1,3}$/.test(val)) {
        attrs.push(`${name}="${val}"`);
      }
    }
  }

  if (tag === 'a' && hasTargetBlank) {
    attrs.push('rel="noopener noreferrer"');
  }

  if (tag === 'img' && hasImageSrc && !hasImageAlt && fallbackImageAlt?.trim()) {
    attrs.push(`alt="${fallbackImageAlt.trim().replace(/"/g, '&quot;')}"`);
  }

  return attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
}

export function sanitizeBlogHtml(html: string, fallbackImageAlt?: string): string {
  if (!html || typeof html !== 'string') return '';

  // 1. Strip HTML comments (prevents conditional/tag-smuggling tricks)
  let cleaned = html.replace(/<!--[\s\S]*?-->/g, '');

  // 2. Strip dangerous container tags along with their inner content (repeat for nested patterns)
  let prev = '';
  while (cleaned !== prev) {
    prev = cleaned;
    cleaned = cleaned.replace(STRIP_BLOCK_TAGS, '');
  }

  // 3. Strip any dangling/unclosed dangerous tags
  cleaned = cleaned.replace(STRIP_UNCLOSED_DANGEROUS_TAGS, '');

  // 4. Filter all remaining tags against allowlist and sanitize attributes
  cleaned = cleaned.replace(/<\s*(\/?)\s*([a-zA-Z0-9]+)([^>]*)>/g, (_full, slash, rawTag, rawAttrs) => {
    const tag = String(rawTag).toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) {
      return '';
    }
    if (slash) {
      return tag === 'br' || tag === 'hr' || tag === 'img' ? '' : `</${tag}>`;
    }
    const cleanAttrs = sanitizeAttributes(tag, String(rawAttrs || ''), fallbackImageAlt);
    return `<${tag}${cleanAttrs}>`;
  });

  return cleaned;
}
