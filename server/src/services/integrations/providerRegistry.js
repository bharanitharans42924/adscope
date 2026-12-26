const MetaAdLibraryProvider = require('./MetaAdLibraryProvider');
const CustomJsonFeedProvider = require('./CustomJsonFeedProvider');
const GoogleAdsTransparencyProvider = require('./GoogleAdsTransparencyProvider');

const providers = new Map();

function registerProvider(provider) {
  providers.set(provider.id, provider);
}

registerProvider(new MetaAdLibraryProvider());
registerProvider(new CustomJsonFeedProvider());
registerProvider(new GoogleAdsTransparencyProvider());

function listProviders() {
  return Array.from(providers.values()).map((p) => p.getMetadata());
}

function getProvider(providerId) {
  return providers.get(providerId) || null;
}

module.exports = { registerProvider, listProviders, getProvider };
