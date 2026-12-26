const axios = require('axios');
const env = require('../config/env');

function isSafePublicUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    // Block cloud metadata and private link-local endpoints
    if (host === '169.254.169.254' || host === 'metadata.google.internal') return false;
    if (/^169\.254\./.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Permitted Official Meta Ad Library API importer.
 * Requires a valid user-supplied or environment META_AD_LIBRARY_ACCESS_TOKEN.
 * Never scrapes or bypasses platform restrictions.
 */
async function fetchFromMetaAdLibrary({ searchTerms, country = 'US', limit = 10, accessToken }) {
  const token = (accessToken || env.metaAdLibraryToken || '').trim();
  if (!token) {
    const err = new Error(
      'Meta Ad Library API access token is required. Provide a valid token in the form or set META_AD_LIBRARY_ACCESS_TOKEN in server/.env.'
    );
    err.statusCode = 400;
    throw err;
  }

  if (!searchTerms || !String(searchTerms).trim()) {
    const err = new Error('Enter search terms (brand or keyword) to query the Meta Ad Library API.');
    err.statusCode = 400;
    throw err;
  }

  const params = {
    access_token: token,
    ad_type: 'ALL',
    ad_reached_countries: JSON.stringify([country.toUpperCase()]),
    search_terms: String(searchTerms).trim(),
    limit: Math.min(Math.max(parseInt(limit, 10) || 10, 1), 25),
    fields: 'id,page_name,ad_creative_bodies,ad_creative_link_titles,ad_creative_link_captions,ad_snapshot_url,ad_delivery_start_time,publisher_platforms',
  };

  try {
    const { data } = await axios.get('https://graph.facebook.com/v20.0/ads_archive', {
      params,
      timeout: 12000,
    });

    const items = Array.isArray(data?.data) ? data.data : [];
    return items.map((item) => {
      const platforms = Array.isArray(item.publisher_platforms) && item.publisher_platforms.length > 0
        ? item.publisher_platforms[0]
        : 'facebook';
      const platformLabel =
        platforms === 'instagram'
          ? 'Instagram'
          : platforms === 'facebook'
          ? 'Meta (Facebook)'
          : platforms.charAt(0).toUpperCase() + platforms.slice(1);

      return {
        brandName: item.page_name || searchTerms.trim(),
        platform: platformLabel,
        headline: (item.ad_creative_link_titles && item.ad_creative_link_titles[0]) || `${item.page_name || searchTerms} Advertisement`,
        adCopy: (item.ad_creative_bodies && item.ad_creative_bodies[0]) || '',
        cta: 'Learn More',
        destinationUrl: '',
        sourceAdUrl: item.ad_snapshot_url || '',
        publicationDate: item.ad_delivery_start_time ? new Date(item.ad_delivery_start_time) : new Date(),
        creativeFormat: 'Static Image',
        externalId: String(item.id || ''),
        sourceType: 'public_api',
      };
    });
  } catch (err) {
    const apiMsg = err.response?.data?.error?.message || err.message;
    const error = new Error(`Meta Ad Library API request failed: ${apiMsg}`);
    error.statusCode = err.response?.status === 400 || err.response?.status === 401 ? 400 : 502;
    throw error;
  }
}

/**
 * Import ads from any user-supplied permitted public JSON REST API endpoint.
 * Expects either a JSON array or an object containing an `ads`/`items`/`data`/`results` array.
 */
async function fetchFromPublicJsonApi({ endpointUrl, apiKey, authHeaderName = 'Authorization', defaultBrand = 'Imported Brand', defaultPlatform = 'Other' }) {
  if (!isSafePublicUrl(endpointUrl)) {
    const err = new Error('Please supply a valid HTTP/HTTPS public API endpoint URL.');
    err.statusCode = 400;
    throw err;
  }

  const headers = { Accept: 'application/json' };
  if (apiKey && String(apiKey).trim()) {
    headers[authHeaderName || 'Authorization'] = apiKey.trim().startsWith('Bearer ') || authHeaderName.toLowerCase() !== 'authorization'
      ? apiKey.trim()
      : `Bearer ${apiKey.trim()}`;
  }

  try {
    const { data } = await axios.get(endpointUrl, {
      headers,
      timeout: 10000,
      maxContentLength: 2 * 1024 * 1024,
    });

    const records = Array.isArray(data)
      ? data
      : data?.ads || data?.items || data?.data || data?.results || [];

    if (!Array.isArray(records) || records.length === 0) {
      const err = new Error('The API returned no array of advertisements (expected JSON array or data/ads/items field).');
      err.statusCode = 400;
      throw err;
    }

    return records.slice(0, 50).map((row) => ({
      brandName: String(row.brandName || row.brand || row.advertiser || defaultBrand).trim(),
      platform: String(row.platform || row.channel || defaultPlatform).trim(),
      headline: String(row.headline || row.title || 'Untitled Advertisement').trim(),
      adCopy: String(row.adCopy || row.copy || row.body || row.description || '').trim(),
      cta: String(row.cta || row.callToAction || '').trim(),
      destinationUrl: String(row.destinationUrl || row.url || row.link || '').trim(),
      sourceAdUrl: String(row.sourceAdUrl || row.adUrl || '').trim(),
      imageUrl: String(row.imageUrl || row.image || row.thumbnail || '').trim(),
      creativeFormat: String(row.creativeFormat || row.format || 'Static Image').trim(),
      category: String(row.category || 'Uncategorized').trim(),
      publicationDate: row.publicationDate || row.date || row.publishedAt ? new Date(row.publicationDate || row.date || row.publishedAt) : new Date(),
      externalId: String(row.id || row.externalId || '').trim(),
      sourceType: 'public_api',
    }));
  } catch (err) {
    if (err.statusCode) throw err;
    const error = new Error(`Failed to fetch public JSON API: ${err.message}`);
    error.statusCode = 502;
    throw error;
  }
}

module.exports = { fetchFromMetaAdLibrary, fetchFromPublicJsonApi, isSafePublicUrl };
