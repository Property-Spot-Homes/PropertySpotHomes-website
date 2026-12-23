export type VideoPlatform = 'instagram' | 'youtube' | 'facebook' | 'vimeo' | 'other';

export interface ParsedVideoLink {
  platform: VideoPlatform;
  canonicalUrl: string;
  embedUrl: string | null;
}

export interface VideoLinkValidationResult {
  valid: boolean;
  normalizedUrl: string | null;
  parsed: ParsedVideoLink | null;
  error?: string;
}

const MAX_VIDEO_URL_LENGTH = 2000;

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
]);

const INSTAGRAM_HOSTS = new Set([
  'instagram.com',
  'www.instagram.com',
  'instagr.am',
  'www.instagr.am',
]);

const FACEBOOK_HOSTS = new Set([
  'facebook.com',
  'www.facebook.com',
  'm.facebook.com',
  'web.facebook.com',
  'fb.watch',
]);

const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com']);

const SAFE_YT_ID = /^[A-Za-z0-9_-]{6,20}$/;
const SAFE_IG_CODE = /^[A-Za-z0-9_-]{5,40}$/;
const SAFE_FB_ID = /^\d{5,30}$/;
const SAFE_FB_SHORT_CODE = /^[A-Za-z0-9_-]{4,40}$/;
const SAFE_VIMEO_ID = /^\d{5,15}$/;
const SAFE_VIMEO_HASH = /^[A-Za-z0-9]{6,24}$/;

function parseYouTube(parsed: URL, host: string): ParsedVideoLink {
  const segments = parsed.pathname.split('/').filter(Boolean);
  let videoId: string | null = null;
  let isShort = false;

  if (host === 'youtu.be') {
    videoId = segments[0] ?? null;
  } else if (parsed.pathname === '/watch' && parsed.searchParams.has('v')) {
    videoId = parsed.searchParams.get('v');
  } else if (
    segments.length >= 2 &&
    (segments[0] === 'shorts' || segments[0] === 'embed' || segments[0] === 'live')
  ) {
    videoId = segments[1];
    isShort = segments[0] === 'shorts';
  }

  if (videoId && SAFE_YT_ID.test(videoId)) {
    const canonicalUrl = isShort
      ? `https://www.youtube.com/shorts/${videoId}`
      : `https://www.youtube.com/watch?v=${videoId}`;
    return {
      platform: 'youtube',
      canonicalUrl,
      embedUrl: `https://www.youtube.com/embed/${videoId}`,
    };
  }

  return {
    platform: 'youtube',
    canonicalUrl: parsed.toString(),
    embedUrl: null,
  };
}

function parseInstagram(parsed: URL): ParsedVideoLink {
  const segments = parsed.pathname.split('/').filter(Boolean);
  let kind: 'p' | 'reel' | 'tv' | null = null;
  let code: string | null = null;

  const normalizeKind = (raw: string): 'p' | 'reel' | 'tv' | null => {
    if (raw === 'p') return 'p';
    if (raw === 'reel' || raw === 'reels') return 'reel';
    if (raw === 'tv') return 'tv';
    return null;
  };

  if (segments.length >= 2) {
    const directKind = normalizeKind(segments[0]);
    if (directKind) {
      kind = directKind;
      code = segments[1];
    } else if (segments.length >= 3) {
      // Handles /{username}/reel/{code}/ and /{username}/p/{code}/
      const userPrefixedKind = normalizeKind(segments[1]);
      if (userPrefixedKind) {
        kind = userPrefixedKind;
        code = segments[2];
      }
    }
  }

  if (kind && code && SAFE_IG_CODE.test(code)) {
    const canonicalUrl = `https://www.instagram.com/${kind}/${code}/`;
    return {
      platform: 'instagram',
      canonicalUrl,
      embedUrl: `https://www.instagram.com/${kind}/${code}/embed/`,
    };
  }

  return {
    platform: 'instagram',
    canonicalUrl: parsed.toString(),
    embedUrl: null,
  };
}

function parseFacebook(parsed: URL, host: string): ParsedVideoLink {
  const segments = parsed.pathname.split('/').filter(Boolean);

  if (host === 'fb.watch') {
    const shortCode = segments[0] ?? '';
    if (SAFE_FB_SHORT_CODE.test(shortCode)) {
      const canonicalUrl = `https://fb.watch/${shortCode}/`;
      return {
        platform: 'facebook',
        canonicalUrl,
        embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
          canonicalUrl
        )}&show_text=false`,
      };
    }
    return {
      platform: 'facebook',
      canonicalUrl: parsed.toString(),
      embedUrl: null,
    };
  }

  // /watch/?v=NUMERIC_ID or /video.php?v=NUMERIC_ID
  if (
    (parsed.pathname.startsWith('/watch') || parsed.pathname === '/video.php') &&
    parsed.searchParams.get('v') &&
    SAFE_FB_ID.test(parsed.searchParams.get('v')!)
  ) {
    const videoId = parsed.searchParams.get('v')!;
    const canonicalUrl = `https://www.facebook.com/watch/?v=${videoId}`;
    return {
      platform: 'facebook',
      canonicalUrl,
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
        canonicalUrl
      )}&show_text=false`,
    };
  }

  // /reel/NUMERIC_ID
  if (segments.length >= 2 && segments[0] === 'reel' && SAFE_FB_ID.test(segments[1])) {
    const canonicalUrl = `https://www.facebook.com/reel/${segments[1]}/`;
    return {
      platform: 'facebook',
      canonicalUrl,
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
        canonicalUrl
      )}&show_text=false`,
    };
  }

  // /{page}/videos/{NUMERIC_ID}/ or /videos/{NUMERIC_ID}/
  const videosIdx = segments.indexOf('videos');
  if (videosIdx !== -1 && segments[videosIdx + 1] && SAFE_FB_ID.test(segments[videosIdx + 1])) {
    const prefix = segments.slice(0, videosIdx).join('/');
    const canonicalPath = prefix
      ? `/${prefix}/videos/${segments[videosIdx + 1]}/`
      : `/videos/${segments[videosIdx + 1]}/`;
    const canonicalUrl = `https://www.facebook.com${canonicalPath}`;
    return {
      platform: 'facebook',
      canonicalUrl,
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
        canonicalUrl
      )}&show_text=false`,
    };
  }

  return {
    platform: 'facebook',
    canonicalUrl: parsed.toString(),
    embedUrl: null,
  };
}

function parseVimeo(parsed: URL, host: string): ParsedVideoLink {
  const segments = parsed.pathname.split('/').filter(Boolean);
  let videoId: string | null = null;
  let unlistedHash: string | null = null;

  if (host === 'player.vimeo.com' && segments[0] === 'video' && segments[1]) {
    videoId = segments[1];
    const h = parsed.searchParams.get('h');
    if (h && SAFE_VIMEO_HASH.test(h)) unlistedHash = h;
  } else if (segments[0] === 'channels' && segments[2] && SAFE_VIMEO_ID.test(segments[2])) {
    videoId = segments[2];
  } else if (segments[0] && SAFE_VIMEO_ID.test(segments[0])) {
    videoId = segments[0];
    if (segments[1] && SAFE_VIMEO_HASH.test(segments[1])) {
      unlistedHash = segments[1];
    }
  }

  if (videoId && SAFE_VIMEO_ID.test(videoId)) {
    const canonicalUrl = unlistedHash
      ? `https://vimeo.com/${videoId}/${unlistedHash}`
      : `https://vimeo.com/${videoId}`;
    const embedUrl = unlistedHash
      ? `https://player.vimeo.com/video/${videoId}?h=${unlistedHash}`
      : `https://player.vimeo.com/video/${videoId}`;
    return {
      platform: 'vimeo',
      canonicalUrl,
      embedUrl,
    };
  }

  return {
    platform: 'vimeo',
    canonicalUrl: parsed.toString(),
    embedUrl: null,
  };
}

/**
 * Pure parser for project & property video links.
 * Accepts ONLY safe https:// URLs.
 * Builds canonical embedUrl exclusively for allowlisted platforms; all other
 * safe https:// links (and unrecognized paths) return embedUrl: null so UI
 * renders an outbound "Watch video" link instead of an iframe.
 */
export function parseVideoLink(rawUrl: string | null | undefined): ParsedVideoLink | null {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed || trimmed.length > MAX_VIDEO_URL_LENGTH) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') {
    return null;
  }

  if (parsed.username || parsed.password) {
    return null;
  }

  const host = parsed.hostname.toLowerCase();

  if (YOUTUBE_HOSTS.has(host)) {
    return parseYouTube(parsed, host);
  }
  if (INSTAGRAM_HOSTS.has(host)) {
    return parseInstagram(parsed);
  }
  if (FACEBOOK_HOSTS.has(host)) {
    return parseFacebook(parsed, host);
  }
  if (VIMEO_HOSTS.has(host)) {
    return parseVimeo(parsed, host);
  }

  return {
    platform: 'other',
    canonicalUrl: parsed.toString(),
    embedUrl: null,
  };
}

export function validateVideoLinkInput(
  rawUrl: string | null | undefined
): VideoLinkValidationResult {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) {
    return { valid: true, normalizedUrl: null, parsed: null };
  }

  if (trimmed.length > MAX_VIDEO_URL_LENGTH) {
    return {
      valid: false,
      normalizedUrl: null,
      parsed: null,
      error: `Video link must be under ${MAX_VIDEO_URL_LENGTH} characters.`,
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    return {
      valid: false,
      normalizedUrl: null,
      parsed: null,
      error: 'Enter a valid HTTPS video link (for example YouTube, Instagram, Facebook, or Vimeo).',
    };
  }

  if (parsedUrl.protocol !== 'https:') {
    return {
      valid: false,
      normalizedUrl: null,
      parsed: null,
      error: 'Video link must start with https://',
    };
  }

  if (parsedUrl.username || parsedUrl.password) {
    return {
      valid: false,
      normalizedUrl: null,
      parsed: null,
      error: 'Video link must not include embedded credentials.',
    };
  }

  const result = parseVideoLink(trimmed);
  if (!result) {
    return {
      valid: false,
      normalizedUrl: null,
      parsed: null,
      error: 'Invalid video link.',
    };
  }

  return {
    valid: true,
    normalizedUrl: result.canonicalUrl,
    parsed: result,
  };
}
