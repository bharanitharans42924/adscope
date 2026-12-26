const axios = require('axios');
const net = require('net');

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '169.254.169.254',
  'metadata.google.internal',
]);

function isPrivateIp(host) {
  const ipType = net.isIP(host);
  if (!ipType) return false;
  if (ipType === 4) {
    const parts = host.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
  }
  if (ipType === 6) {
    const lower = host.toLowerCase();
    if (lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) return true;
  }
  return false;
}

function isSafePublicUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (BLOCKED_HOSTNAMES.has(host)) return false;
    if (isPrivateIp(host)) return false;
    return true;
  } catch {
    return false;
  }
}

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .trim();
}

function getMetaTag(html, attrNames) {
  for (const name of attrNames) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']*)["'][^>]*>`, 'i');
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`, 'i');
    const m = html.match(re1) || html.match(re2);
    if (m && m[1]?.trim()) return decodeHtmlEntities(m[1]);
  }
  return '';
}

function inferPlatformFromUrl(urlStr) {
  const lower = urlStr.toLowerCase();
  if (lower.includes('facebook.com') || lower.includes('fb.com')) return 'Meta (Facebook)';
  if (lower.includes('instagram.com')) return 'Instagram';
  if (lower.includes('linkedin.com')) return 'LinkedIn';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'YouTube';
  if (lower.includes('tiktok.com')) return 'TikTok';
  if (lower.includes('google.com')) return 'Google Search';
  if (lower.includes('twitter.com') || lower.includes('x.com')) return 'X (Twitter)';
  if (lower.includes('pinterest.com')) return 'Pinterest';
  return 'Other';
}

function inferBrandFromUrl(urlStr) {
  try {
    const host = new URL(urlStr).hostname.replace(/^www\./i, '');
    const core = host.split('.')[0] || '';
    if (!core) return '';
    return core.charAt(0).toUpperCase() + core.slice(1);
  } catch {
    return '';
  }
}

/**
 * Checks robots.txt politely to see if general bots (`*`) are disallowed from fetching the path.
 */
async function isAllowedByRobots(parsedUrl) {
  const robotsUrl = `${parsedUrl.origin}/robots.txt`;
  try {
    const { data } = await axios.get(robotsUrl, {
      timeout: 3500,
      maxContentLength: 200 * 1024,
      headers: { 'User-Agent': 'AdScope-Research-Bot/1.0' },
      validateStatus: (s) => s >= 200 && s < 500,
    });
    if (typeof data !== 'string') return true;
    const lines = data.split(/\r?\n/);
    let inWildcardSection = false;
    const pathname = parsedUrl.pathname || '/';
    for (const rawLine of lines) {
      const line = rawLine.split('#')[0].trim();
      if (!line) continue;
      if (/^user-agent\s*:/i.test(line)) {
        const agent = line.split(':')[1].trim();
        inWildcardSection = agent === '*';
      } else if (inWildcardSection && /^disallow\s*:/i.test(line)) {
        const rule = line.split(':').slice(1).join(':').trim();
        if (rule === '/') return false;
        if (rule && pathname.startsWith(rule)) return false;
      }
    }
    return true;
  } catch {
    // If robots.txt cannot be reached, proceed cautiously and still respect HTTP auth/block responses.
    return true;
  }
}

function looksLikeGateOrChallenge(html = '', finalUrl = '') {
  const sample = html.slice(0, 12000).toLowerCase();
  const markers = [
    'cf-challenge',
    'cf-browser-verification',
    'verify you are human',
    'captcha',
    'recaptcha',
    'hcaptcha',
    'turnstile',
    'just a moment...',
    'attention required',
    'access denied',
    'enable javascript and cookies',
    'please sign in to continue',
    'log in to continue',
  ];
  if (markers.some((m) => sample.includes(m))) return true;
  const lowerUrl = String(finalUrl || '').toLowerCase();
  if (/\/(login|signin|auth|checkpoint|challenge)\b/.test(lowerUrl)) return true;
  return false;
}

/**
 * Fetches publicly accessible OpenGraph / HTML metadata ONLY where automated access is permitted.
 * Never bypasses authentication, robots.txt restrictions, rate limits, or anti-bot gates.
 */
async function fetchPublicAdUrlMetadata(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!isSafePublicUrl(trimmed)) {
    const err = new Error('Please enter a valid publicly accessible HTTP/HTTPS URL.');
    err.statusCode = 400;
    throw err;
  }

  const parsed = new URL(trimmed);
  const inferredPlatform = inferPlatformFromUrl(trimmed);
  const inferredBrand = inferBrandFromUrl(trimmed);

  // Known gated ad platforms explicitly require manual entry or official API tokens
  if (/(^|\.)facebook\.com$|(^|\.)instagram\.com$|(^|\.)linkedin\.com$|(^|\.)tiktok\.com$/i.test(parsed.hostname)) {
    return {
      status: 'blocked',
      reason: 'platform_restricted',
      message: `${parsed.hostname} restricts automated access to advertisement pages and requires authentication or an official API token. Please enter the advertisement details manually below, or use the API Integration tab.`,
      suggested: {
        brand: '',
        platform: inferredPlatform,
        sourceAdUrl: trimmed,
        destinationUrl: '',
      },
    };
  }

  const robotsAllowed = await isAllowedByRobots(parsed);
  if (!robotsAllowed) {
    return {
      status: 'blocked',
      reason: 'robots_disallowed',
      message: `Automated access to ${parsed.origin}${parsed.pathname} is disallowed by the site's robots.txt policy. Please enter the advertisement details manually.`,
      suggested: {
        brand: inferredBrand,
        platform: inferredPlatform,
        sourceAdUrl: trimmed,
        destinationUrl: trimmed,
      },
    };
  }

  try {
    const response = await axios.get(trimmed, {
      timeout: 8000,
      maxRedirects: 4,
      maxContentLength: 1024 * 1024,
      headers: {
        'User-Agent': 'AdScope-Research-Bot/1.0 (Academic/Research Metadata Reader)',
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
      },
      validateStatus: () => true,
    });

    const finalUrl = response.request?.res?.responseUrl || trimmed;
    if ([401, 403, 406, 429, 451, 503].includes(response.status)) {
      return {
        status: 'blocked',
        reason: response.status === 401 ? 'auth_required' : 'access_denied',
        httpStatus: response.status,
        message: `The target site returned HTTP ${response.status} (${response.status === 401 ? 'authentication required' : 'automated access blocked or rate-limited'}). AdScope respects site restrictions — please enter the advertisement information manually.`,
        suggested: {
          brand: inferredBrand,
          platform: inferredPlatform,
          sourceAdUrl: trimmed,
          destinationUrl: trimmed,
        },
      };
    }

    if (response.status >= 400) {
      return {
        status: 'error',
        httpStatus: response.status,
        message: `Could not retrieve URL (HTTP ${response.status}). Please verify the link or enter the advertisement details manually.`,
        suggested: {
          brand: inferredBrand,
          platform: inferredPlatform,
          sourceAdUrl: trimmed,
          destinationUrl: trimmed,
        },
      };
    }

    const contentType = String(response.headers?.['content-type'] || '').toLowerCase();
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
      return {
        status: 'blocked',
        reason: 'unsupported_content_type',
        message: `This URL returned "${contentType || 'non-HTML content'}" rather than a public webpage with metadata. Please enter the advertisement details manually.`,
        suggested: {
          brand: inferredBrand,
          platform: inferredPlatform,
          sourceAdUrl: trimmed,
          destinationUrl: trimmed,
        },
      };
    }

    const html = String(response.data || '');
    if (looksLikeGateOrChallenge(html, finalUrl)) {
      return {
        status: 'blocked',
        reason: 'auth_or_bot_gate',
        message: 'This URL presents a login screen, anti-bot check, or verification gate. AdScope will not bypass access restrictions — please enter the advertisement details manually.',
        suggested: {
          brand: inferredBrand,
          platform: inferredPlatform,
          sourceAdUrl: trimmed,
          destinationUrl: trimmed,
        },
      };
    }

    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const ogTitle = getMetaTag(html, ['og:title', 'twitter:title']);
    const ogDesc = getMetaTag(html, ['og:description', 'description', 'twitter:description']);
    const ogImage = getMetaTag(html, ['og:image', 'twitter:image']);
    const ogSite = getMetaTag(html, ['og:site_name', 'application-name']);

    let resolvedImage = ogImage;
    if (resolvedImage && !/^https?:\/\//i.test(resolvedImage)) {
      try {
        resolvedImage = new URL(resolvedImage, finalUrl).toString();
      } catch {
        resolvedImage = '';
      }
    }

    const headline = ogTitle || (titleMatch ? decodeHtmlEntities(titleMatch[1]) : '');
    const brand = ogSite || inferredBrand;

    return {
      status: 'ok',
      message: 'Public metadata retrieved successfully. Review and complete any missing fields before saving.',
      extracted: {
        brand,
        headline: headline.slice(0, 300),
        description: ogDesc.slice(0, 1500),
        adCopy: ogDesc.slice(0, 1500),
        platform: inferredPlatform,
        creativeType: resolvedImage ? 'Static Image' : 'Text / Display',
        callToAction: 'Learn More',
        productCategory: 'General',
        destinationUrl: finalUrl,
        sourceAdUrl: trimmed,
        imageUrl: resolvedImage,
        publishedAt: new Date().toISOString().slice(0, 10),
        source: 'url_import',
      },
    };
  } catch (err) {
    return {
      status: 'error',
      reason: 'network_error',
      message: `Unable to reach the URL (${err.message}). Please check connectivity or enter the advertisement details manually.`,
      suggested: {
        brand: inferredBrand,
        platform: inferredPlatform,
        sourceAdUrl: trimmed,
        destinationUrl: trimmed,
      },
    };
  }
}

module.exports = { isSafePublicUrl, fetchPublicAdUrlMetadata };
