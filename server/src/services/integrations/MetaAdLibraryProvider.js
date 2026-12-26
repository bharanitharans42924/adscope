const axios = require('axios');
const env = require('../../config/env');
const BaseAdProvider = require('./BaseAdProvider');

class MetaAdLibraryProvider extends BaseAdProvider {
  constructor() {
    super({
      id: 'meta_ad_library',
      name: 'Meta Ad Library API',
      description: 'Official Meta Graph API endpoint (v20.0 ads_archive) for permitted public ad research.',
      authType: 'Bearer / Developer Access Token',
      docsUrl: 'https://www.facebook.com/ads/library/api/',
      status: env.metaAdLibraryToken ? 'ready' : 'requires_token',
      envConfigured: Boolean(env.metaAdLibraryToken),
      fields: [
        { name: 'searchTerms', label: 'Search Terms / Brand', type: 'text', required: true, placeholder: 'e.g. Nike' },
        { name: 'country', label: 'Reached Country (ISO)', type: 'text', required: false, defaultValue: 'US', placeholder: 'US' },
        { name: 'limit', label: 'Max Results (1–25)', type: 'number', required: false, defaultValue: 10 },
        { name: 'accessToken', label: 'Access Token (optional if set in server/.env)', type: 'password', required: false, placeholder: 'META_AD_LIBRARY_ACCESS_TOKEN' },
      ],
    });
  }

  async fetchAds(config = {}) {
    const token = String(config.accessToken || env.metaAdLibraryToken || '').trim();
    if (!token) {
      const err = new Error(
        'Meta Ad Library API access token is required. Enter your authorized token or set META_AD_LIBRARY_ACCESS_TOKEN in server/.env.'
      );
      err.statusCode = 400;
      throw err;
    }

    const searchTerms = String(config.searchTerms || '').trim();
    if (!searchTerms) {
      const err = new Error('Please enter search terms (brand or keyword) to query Meta Ad Library API.');
      err.statusCode = 400;
      throw err;
    }

    const country = String(config.country || 'US').toUpperCase().slice(0, 2);
    const limit = Math.min(Math.max(parseInt(config.limit, 10) || 10, 1), 25);

    try {
      const { data } = await axios.get('https://graph.facebook.com/v20.0/ads_archive', {
        timeout: 12000,
        params: {
          access_token: token,
          ad_type: 'ALL',
          ad_reached_countries: JSON.stringify([country]),
          search_terms: searchTerms,
          limit,
          fields:
            'id,page_name,ad_creative_bodies,ad_creative_link_titles,ad_creative_link_descriptions,ad_snapshot_url,ad_delivery_start_time,publisher_platforms',
        },
      });

      const items = Array.isArray(data?.data) ? data.data : [];
      return items.map((item) => {
        const firstPlat = Array.isArray(item.publisher_platforms) && item.publisher_platforms[0]
          ? item.publisher_platforms[0]
          : 'facebook';
        const platform =
          firstPlat === 'instagram'
            ? 'Instagram'
            : firstPlat === 'facebook'
            ? 'Meta (Facebook)'
            : firstPlat.charAt(0).toUpperCase() + firstPlat.slice(1);

        return this.normalizeAd({
          id: item.id,
          brand: item.page_name || searchTerms,
          headline: item.ad_creative_link_titles?.[0] || `${item.page_name || searchTerms} Ad`,
          description: item.ad_creative_link_descriptions?.[0] || '',
          adCopy: item.ad_creative_bodies?.[0] || '',
          platform,
          callToAction: 'Learn More',
          sourceAdUrl: item.ad_snapshot_url || '',
          publishedAt: item.ad_delivery_start_time || new Date(),
          creativeType: 'Static Image',
        });
      });
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message;
      const wrapped = new Error(`Meta Ad Library API error: ${msg}`);
      wrapped.statusCode = err.response?.status === 400 || err.response?.status === 401 ? 400 : 502;
      throw wrapped;
    }
  }
}

module.exports = MetaAdLibraryProvider;
