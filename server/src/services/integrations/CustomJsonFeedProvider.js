const axios = require('axios');
const BaseAdProvider = require('./BaseAdProvider');
const { isSafePublicUrl } = require('../urlMetadataService');

class CustomJsonFeedProvider extends BaseAdProvider {
  constructor() {
    super({
      id: 'json_feed',
      name: 'Authorized JSON REST API',
      description: 'Connect any permitted partner or public REST endpoint returning a JSON array (or data/ads/items field).',
      authType: 'Optional API Key / Bearer Token',
      docsUrl: '',
      status: 'ready',
      envConfigured: false,
      fields: [
        { name: 'endpointUrl', label: 'API Endpoint URL', type: 'url', required: true, placeholder: 'https://api.example.com/v1/ads' },
        { name: 'apiKey', label: 'API Key / Bearer Token (optional)', type: 'password', required: false, placeholder: 'Sent via selected header' },
        { name: 'authHeaderName', label: 'Auth Header Name', type: 'text', required: false, defaultValue: 'Authorization', placeholder: 'Authorization or X-API-Key' },
        { name: 'defaultBrand', label: 'Default Brand (fallback)', type: 'text', required: false, placeholder: 'Brand name if missing' },
        { name: 'defaultPlatform', label: 'Default Platform (fallback)', type: 'text', required: false, defaultValue: 'Other', placeholder: 'Meta (Facebook)' },
        { name: 'productCategory', label: 'Default Product Category', type: 'text', required: false, defaultValue: 'General', placeholder: 'SaaS / Retail' },
      ],
    });
  }

  async fetchAds(config = {}) {
    const endpointUrl = String(config.endpointUrl || '').trim();
    if (!endpointUrl || !isSafePublicUrl(endpointUrl)) {
      const err = new Error('Please supply a valid public HTTP/HTTPS API endpoint URL (private/metadata IPs are blocked).');
      err.statusCode = 400;
      throw err;
    }

    const headerName = String(config.authHeaderName || 'Authorization').trim();
    const headers = { Accept: 'application/json', 'User-Agent': 'AdScope-Research-Platform/1.0' };
    if (config.apiKey && String(config.apiKey).trim()) {
      const rawKey = String(config.apiKey).trim();
      headers[headerName] =
        headerName.toLowerCase() === 'authorization' && !rawKey.toLowerCase().startsWith('bearer ')
          ? `Bearer ${rawKey}`
          : rawKey;
    }

    try {
      const { data } = await axios.get(endpointUrl, {
        headers,
        timeout: 10000,
        maxContentLength: 2 * 1024 * 1024,
      });

      const list = Array.isArray(data)
        ? data
        : data?.ads || data?.items || data?.data || data?.results || [];

      if (!Array.isArray(list) || list.length === 0) {
        const err = new Error('Endpoint did not return any advertisements array (expected array or data/ads/items field).');
        err.statusCode = 400;
        throw err;
      }

      return list.slice(0, 50).map((row) =>
        this.normalizeAd(row, {
          brand: config.defaultBrand || 'Imported Brand',
          platform: config.defaultPlatform || 'Other',
          productCategory: config.productCategory || 'General',
        })
      );
    } catch (err) {
      if (err.statusCode) throw err;
      const wrapped = new Error(`Failed to fetch JSON API: ${err.message}`);
      wrapped.statusCode = err.response?.status === 401 || err.response?.status === 403 ? 400 : 502;
      throw wrapped;
    }
  }
}

module.exports = CustomJsonFeedProvider;
