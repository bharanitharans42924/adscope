/**
 * Base class for extensible, authorized advertising data API providers.
 * All providers must rely strictly on official APIs or user-authorized endpoints.
 */
class BaseAdProvider {
  constructor({ id, name, description, authType, docsUrl, status = 'ready', envConfigured = false, fields = [] }) {
    this.id = id;
    this.name = name;
    this.description = description;
    this.authType = authType;
    this.docsUrl = docsUrl;
    this.status = status; // 'ready' | 'requires_token' | 'manual_export_only'
    this.envConfigured = envConfigured;
    this.fields = fields;
  }

  getMetadata() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      authType: this.authType,
      docsUrl: this.docsUrl,
      status: this.status,
      envConfigured: this.envConfigured,
      fields: this.fields,
    };
  }

  // eslint-disable-next-line no-unused-vars
  async fetchAds(_config) {
    throw new Error(`fetchAds() is not implemented for provider "${this.id}".`);
  }

  normalizeAd(raw = {}, defaults = {}) {
    const parsedDate = raw.publishedAt || raw.publicationDate || raw.date
      ? new Date(raw.publishedAt || raw.publicationDate || raw.date)
      : new Date();

    return {
      brand: String(raw.brand || raw.brandName || raw.advertiser || defaults.brand || 'Imported Brand').trim(),
      headline: String(raw.headline || raw.title || 'Untitled Advertisement').trim().slice(0, 300),
      description: String(raw.description || raw.summary || '').trim().slice(0, 1500),
      adCopy: String(raw.adCopy || raw.copy || raw.body || raw.text || '').trim().slice(0, 5000),
      platform: String(raw.platform || raw.channel || defaults.platform || 'Other').trim(),
      creativeType: String(raw.creativeType || raw.creativeFormat || raw.format || 'Static Image').trim(),
      callToAction: String(raw.callToAction || raw.cta || '').trim().slice(0, 120),
      productCategory: String(raw.productCategory || raw.category || defaults.productCategory || 'General').trim(),
      destinationUrl: String(raw.destinationUrl || raw.url || raw.link || '').trim(),
      sourceAdUrl: String(raw.sourceAdUrl || raw.adUrl || raw.snapshotUrl || '').trim(),
      imageUrl: String(raw.imageUrl || raw.image || raw.thumbnail || '').trim(),
      publishedAt: Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
      collectedAt: new Date(),
      externalId: String(raw.externalId || raw.id || '').trim(),
      source: 'api',
      integrationProvider: this.id,
      analysisStatus: 'pending',
    };
  }
}

module.exports = BaseAdProvider;
