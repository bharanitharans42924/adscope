const { parse } = require('csv-parse/sync');

const HEADER_ALIASES = {
  brandname: 'brand',
  brand: 'brand',
  advertiser: 'brand',
  company: 'brand',
  headline: 'headline',
  title: 'headline',
  description: 'description',
  summary: 'description',
  adcopy: 'adCopy',
  copy: 'adCopy',
  body: 'adCopy',
  text: 'adCopy',
  mainadcopy: 'adCopy',
  platform: 'platform',
  channel: 'platform',
  source: 'platform',
  creativetype: 'creativeType',
  creativeformat: 'creativeType',
  format: 'creativeType',
  calltoaction: 'callToAction',
  cta: 'callToAction',
  button: 'callToAction',
  productcategory: 'productCategory',
  category: 'productCategory',
  messagecategory: 'productCategory',
  destinationurl: 'destinationUrl',
  url: 'destinationUrl',
  link: 'destinationUrl',
  sourceadurl: 'sourceAdUrl',
  adurl: 'sourceAdUrl',
  imageurl: 'imageUrl',
  image: 'imageUrl',
  publishedat: 'publishedAt',
  publicationdate: 'publishedAt',
  date: 'publishedAt',
  notes: 'notes',
};

function isValidUrlOrEmpty(val) {
  if (!val) return true;
  try {
    const parsed = new URL(val);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

/**
 * Parses and strictly validates every CSV row.
 * Returns summary stats, preview rows with status & errors, validRows, and invalidRows.
 */
function validateCsvBuffer(buffer) {
  const raw = buffer.toString('utf8').replace(/^\uFEFF/, '');
  const records = parse(raw, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  });

  const allRows = [];
  const validRows = [];
  const invalidRows = [];

  records.forEach((rawRow, index) => {
    const rowNumber = index + 2; // +1 header, +1 1-indexed
    const item = {};
    Object.entries(rawRow).forEach(([key, value]) => {
      const cleanKey = key.replace(/[\s_-]+/g, '').toLowerCase();
      const target = HEADER_ALIASES[cleanKey];
      if (target) item[target] = String(value ?? '').trim();
    });

    const rowErrors = [];
    if (!item.brand) rowErrors.push('Brand name is required');
    if (!item.headline) rowErrors.push('Headline is required');
    if (!item.platform) rowErrors.push('Platform is required');

    if (item.destinationUrl && !isValidUrlOrEmpty(item.destinationUrl)) {
      rowErrors.push('Destination URL must start with http:// or https://');
    }
    if (item.imageUrl && !isValidUrlOrEmpty(item.imageUrl)) {
      rowErrors.push('Image URL must start with http:// or https://');
    }

    let parsedDate = new Date();
    if (item.publishedAt) {
      const candidate = new Date(item.publishedAt);
      if (Number.isNaN(candidate.getTime())) {
        rowErrors.push(`Invalid publication date "${item.publishedAt}"`);
      } else {
        parsedDate = candidate;
      }
    }

    const normalized = {
      rowNumber,
      brand: item.brand || '',
      headline: item.headline || '',
      description: item.description || '',
      adCopy: item.adCopy || '',
      platform: item.platform || '',
      creativeType: item.creativeType || 'Static Image',
      callToAction: item.callToAction || '',
      productCategory: item.productCategory || 'General',
      destinationUrl: item.destinationUrl || '',
      sourceAdUrl: item.sourceAdUrl || '',
      imageUrl: item.imageUrl || '',
      publishedAt: rowErrors.some((e) => e.startsWith('Invalid publication date'))
        ? item.publishedAt
        : parsedDate.toISOString(),
      collectedAt: new Date().toISOString(),
      source: 'csv',
      analysisStatus: 'pending',
      notes: item.notes || '',
      valid: rowErrors.length === 0,
      errors: rowErrors,
    };

    allRows.push(normalized);
    if (normalized.valid) {
      validRows.push(normalized);
    } else {
      invalidRows.push(normalized);
    }
  });

  return {
    totalRows: allRows.length,
    validCount: validRows.length,
    invalidCount: invalidRows.length,
    detectedHeaders: records.length > 0 ? Object.keys(records[0]) : [],
    rows: allRows,
    validRows,
    invalidRows,
  };
}

// Legacy helper used by older callers
function parseCsvBuffer(buffer) {
  const result = validateCsvBuffer(buffer);
  return {
    rows: result.validRows.map((r) => ({
      ...r,
      brandName: r.brand,
      creativeFormat: r.creativeType,
      cta: r.callToAction,
      category: r.productCategory,
      publicationDate: new Date(r.publishedAt),
      sourceType: 'csv',
    })),
    errors: result.invalidRows.map((r) => `Row ${r.rowNumber}: ${r.errors.join('; ')}`),
  };
}

module.exports = { validateCsvBuffer, parseCsvBuffer };
