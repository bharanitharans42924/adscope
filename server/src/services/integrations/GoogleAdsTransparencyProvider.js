const BaseAdProvider = require('./BaseAdProvider');

/**
 * Placeholder extensible adapter for Google Ads Transparency Center (BigQuery public dataset).
 * Demonstrates how new permitted API providers plug cleanly into AdScope without scraping.
 */
class GoogleAdsTransparencyProvider extends BaseAdProvider {
  constructor() {
    super({
      id: 'google_ads_transparency',
      name: 'Google Ads Transparency (BigQuery / CSV)',
      description: 'Extensible adapter slot for Google Ads Transparency public BigQuery exports via authorized GCP credentials.',
      authType: 'Google Cloud Service Account / CSV Export',
      docsUrl: 'https://adstransparency.google.com/',
      status: 'manual_export_only',
      envConfigured: false,
      fields: [],
    });
  }

  async fetchAds() {
    const err = new Error(
      'Direct unauthenticated queries to Google Ads Transparency Center are not used by AdScope. Export authorized BigQuery results to CSV and upload them in the CSV Import tab, or register a GCP BigQuery proxy endpoint under Authorized JSON REST API.'
    );
    err.statusCode = 400;
    throw err;
  }
}

module.exports = GoogleAdsTransparencyProvider;
