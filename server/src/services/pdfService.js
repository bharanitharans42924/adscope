const PDFDocument = require('pdfkit');

const COLORS = {
  navy: '#0B1221',
  blue: '#2563EB',
  violet: '#7C3AED',
  slate900: '#0F172A',
  slate600: '#475569',
  slate400: '#94A3B8',
  slate200: '#E2E8F0',
  slate50: '#F8FAFC',
  violetSoft: '#F5F3FF',
  blueSoft: '#EFF6FF',
  emerald: '#059669',
};

const REPORT_TYPE_LABELS = {
  competitor_analysis: 'Competitor Analysis Report',
  ad_summary: 'Advertisement Summary Report',
  brand_comparison: 'Brand Comparison Report',
};

function drawSectionHeader(doc, title, tag, tagColor = COLORS.blue) {
  ensureSpace(doc, 46);
  const y = doc.y;
  doc.fillColor(COLORS.slate900).font('Helvetica-Bold').fontSize(13).text(title, 48, y);
  if (tag) {
    const tagW = doc.font('Helvetica-Bold').fontSize(7.5).widthOfString(tag) + 14;
    const tagX = 547 - tagW;
    doc.roundedRect(tagX, y + 1, tagW, 15, 4).fill(tagColor);
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(7.5).text(tag, tagX, y + 5, { width: tagW, align: 'center' });
  }
  doc.moveTo(48, y + 20).lineTo(547, y + 20).strokeColor(COLORS.slate200).lineWidth(1).stroke();
  doc.y = y + 30;
}

function ensureSpace(doc, requiredHeight) {
  if (doc.y + requiredHeight > 745) {
    doc.addPage();
    doc.y = 48;
  }
}

function drawBarList(doc, title, items, labelKey, accent = COLORS.blue) {
  if (!items || items.length === 0) return;
  ensureSpace(doc, 32 + Math.min(items.length, 6) * 20);
  doc.fillColor(COLORS.slate900).font('Helvetica-Bold').fontSize(10).text(title, 48, doc.y);
  doc.y += 16;

  const maxCount = Math.max(...items.map((i) => i.count || 0), 1);
  items.slice(0, 6).forEach((item) => {
    const y = doc.y;
    const label = String(item[labelKey] || item.label || 'Unknown').slice(0, 34);
    const count = item.count || 0;
    const pct = item.percentage !== undefined ? `${item.percentage}%` : '';

    doc.fillColor(COLORS.slate600).font('Helvetica').fontSize(8.5).text(label, 48, y + 1, { width: 175 });
    doc.roundedRect(230, y + 2, 230, 9, 4).fill(COLORS.slate200);
    const barW = Math.max((count / maxCount) * 230, 4);
    doc.roundedRect(230, y + 2, barW, 9, 4).fill(accent);
    doc.fillColor(COLORS.slate900).font('Helvetica-Bold').fontSize(8.5).text(`${count} ${pct ? `(${pct})` : ''}`, 468, y + 1, { width: 80, align: 'right' });
    doc.y = y + 19;
  });
  doc.y += 8;
}

function streamReportPdf(res, report, user) {
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 44, bottom: 52, left: 48, right: 48 },
    bufferPages: true,
    info: {
      Title: report.title,
      Author: user?.name || 'AdScope Research Platform',
      Subject: REPORT_TYPE_LABELS[report.reportType] || 'Advertising Research Report',
    },
  });

  const safeFilename = (report.title || 'adscope-report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${safeFilename || 'adscope-report'}.pdf"`);
  doc.pipe(res);

  // Header Banner
  doc.rect(0, 0, 595.28, 128).fill(COLORS.navy);
  doc.rect(0, 124, 595.28, 4).fill(COLORS.blue);
  doc.rect(360, 124, 235.28, 4).fill(COLORS.violet);

  doc.fillColor('#93C5FD').font('Helvetica-Bold').fontSize(9).text('ADSCOPE  •  ADVERTISING RESEARCH & ANALYSIS PLATFORM', 48, 30);
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(20).text(report.title, 48, 50, { width: 499 });
  const typeLabel = REPORT_TYPE_LABELS[report.reportType] || 'Research Report';
  const generatedStr = new Date(report.createdAt || Date.now()).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const authorTitle = user?.preferences?.reportAuthorTitle || user?.name || 'Analyst';
  doc.fillColor('#CBD5E1').font('Helvetica').fontSize(9.5).text(
    `${typeLabel}  |  Generated ${generatedStr}  |  Prepared by ${authorTitle}`,
    48,
    92
  );

  doc.y = 148;

  // Report Metadata Box
  const stats = report.summaryStats || {};
  const kpis = [
    { label: 'TOTAL ADS ANALYZED', value: String(report.adCount || stats.totalAds || 0) },
    { label: 'BRANDS COVERED', value: String(stats.uniqueBrands || (report.brands?.length || 0)) },
    { label: 'TOP PLATFORM', value: String(stats.topPlatform || 'N/A').slice(0, 18) },
    { label: 'TOP MESSAGE', value: String(stats.topCategory || 'N/A').slice(0, 18) },
  ];

  const boxW = 118;
  const gap = 8.6;
  kpis.forEach((kpi, idx) => {
    const bx = 48 + idx * (boxW + gap);
    doc.roundedRect(bx, doc.y, boxW, 54, 6).fillAndStroke(COLORS.slate50, COLORS.slate200);
    doc.fillColor(COLORS.slate400).font('Helvetica-Bold').fontSize(7).text(kpi.label, bx + 10, doc.y + 11, { width: boxW - 20 });
    doc.fillColor(COLORS.slate900).font('Helvetica-Bold').fontSize(kpi.value.length > 10 ? 11 : 15).text(kpi.value, bx + 10, doc.y + 26, { width: boxW - 20 });
  });
  doc.y += 72;

  if (report.notes) {
    doc.roundedRect(48, doc.y, 499, 44, 6).fill(COLORS.blueSoft);
    doc.fillColor(COLORS.blue).font('Helvetica-Bold').fontSize(8).text('RESEARCHER NOTES', 58, doc.y + 8);
    doc.fillColor(COLORS.slate900).font('Helvetica').fontSize(8.8).text(report.notes, 58, doc.y + 20, { width: 479 });
    doc.y += 58;
  }

  // MEASURED DATA SECTION
  drawSectionHeader(doc, 'Measured Dataset Metrics', 'MEASURED DATA', COLORS.blue);
  const measured = report.snapshot?.measuredData || {};
  drawBarList(doc, 'Message Category Distribution', measured.messageCategories, 'category', COLORS.blue);
  drawBarList(doc, 'Advertising Platform Distribution', measured.platforms, 'platform', COLORS.emerald);
  drawBarList(doc, 'Creative Format Distribution', measured.creativeFormats, 'format', COLORS.violet);
  drawBarList(doc, 'Most Frequent Call-to-Actions (CTAs)', measured.topCtas, 'cta', '#0EA5E9');
  if (measured.commonOffers?.length) {
    drawBarList(doc, 'Detected Promotional Offers', measured.commonOffers, 'offer', '#F59E0B');
  }

  // Brand Comparison Matrix
  const brandProfiles = measured.brandProfiles || [];
  if (brandProfiles.length > 0) {
    ensureSpace(doc, 90);
    drawSectionHeader(doc, 'Brand Comparison Matrix', 'MEASURED DATA', COLORS.blue);

    const cols = [
      { label: 'Brand', x: 48, w: 96 },
      { label: 'Ads', x: 146, w: 32 },
      { label: 'Dominant Message', x: 180, w: 122 },
      { label: 'Top Format', x: 304, w: 78 },
      { label: 'Top CTA', x: 384, w: 80 },
      { label: 'Promo %', x: 466, w: 42 },
      { label: 'HL Score', x: 508, w: 40 },
    ];

    let ty = doc.y;
    doc.rect(48, ty, 499, 20).fill(COLORS.navy);
    cols.forEach((c) => {
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(7.5).text(c.label, c.x + 3, ty + 6, { width: c.w - 4 });
    });
    ty += 20;

    brandProfiles.slice(0, 12).forEach((bp, i) => {
      if (ty > 730) {
        doc.addPage();
        ty = 48;
      }
      if (i % 2 === 1) {
        doc.rect(48, ty, 499, 20).fill(COLORS.slate50);
      }
      doc.fillColor(COLORS.slate900).font('Helvetica-Bold').fontSize(7.8).text(String(bp.brandName || '').slice(0, 18), cols[0].x + 3, ty + 6, { width: cols[0].w - 4 });
      doc.fillColor(COLORS.slate600).font('Helvetica').fontSize(7.8).text(String(bp.adCount ?? 0), cols[1].x + 3, ty + 6, { width: cols[1].w - 4 });
      doc.text(String(bp.dominantCategory || '').slice(0, 24), cols[2].x + 3, ty + 6, { width: cols[2].w - 4 });
      doc.text(String(bp.dominantFormat || '').slice(0, 15), cols[3].x + 3, ty + 6, { width: cols[3].w - 4 });
      doc.text(String(bp.dominantCta || '').slice(0, 16), cols[4].x + 3, ty + 6, { width: cols[4].w - 4 });
      doc.text(`${bp.promotionalShare ?? 0}%`, cols[5].x + 3, ty + 6, { width: cols[5].w - 4 });
      doc.text(`${bp.avgHeadlineScore ?? 0}`, cols[6].x + 3, ty + 6, { width: cols[6].w - 4 });
      doc.moveTo(48, ty + 20).lineTo(547, ty + 20).strokeColor(COLORS.slate200).lineWidth(0.5).stroke();
      ty += 20;
    });
    doc.y = ty + 18;
  }

  // AI / NLP INTERPRETATIONS SECTION
  const interpretations = report.interpretations || [];
  if (interpretations.length > 0) {
    drawSectionHeader(doc, 'Automated NLP & Strategic Interpretations', 'AI / NLP INTERPRETATION', COLORS.violet);
    if (user?.preferences?.includeAiDisclaimer !== false) {
      doc.fillColor(COLORS.slate600).font('Helvetica-Oblique').fontSize(8).text(
        'Disclaimer: Interpretations below are automatically generated by the AdScope Python NLP engine (TF-IDF Multinomial Naive Bayes + rule-enhanced extraction) from the measured data above.',
        48,
        doc.y,
        { width: 499 }
      );
      doc.y += 28;
    }

    interpretations.forEach((item) => {
      ensureSpace(doc, 68);
      const startY = doc.y;
      doc.roundedRect(48, startY, 499, 58, 6).fillAndStroke(COLORS.violetSoft, '#DDD6FE');
      doc.fillColor(COLORS.violet).font('Helvetica-Bold').fontSize(7.2).text(
        `${(item.type || 'INTERPRETATION').toUpperCase()}  •  CONFIDENCE: ${(item.confidence || 'MODERATE').toUpperCase()}`,
        58,
        startY + 8
      );
      doc.fillColor(COLORS.slate900).font('Helvetica-Bold').fontSize(9.5).text(item.title || 'Insight', 58, startY + 20, { width: 478 });
      doc.fillColor(COLORS.slate600).font('Helvetica').fontSize(8.2).text(item.summary || '', 58, startY + 34, { width: 478 });
      doc.y = startY + 66;
    });
  }

  // Sample Advertisements Table
  const sampleAds = report.snapshot?.sampleAds || [];
  if (sampleAds.length > 0) {
    drawSectionHeader(doc, 'Included Advertisement Samples', 'SOURCE DATA', COLORS.slate600);
    sampleAds.slice(0, 12).forEach((ad) => {
      ensureSpace(doc, 46);
      const y = doc.y;
      doc.roundedRect(48, y, 499, 38, 4).fillAndStroke('#FFFFFF', COLORS.slate200);
      doc.fillColor(COLORS.slate900).font('Helvetica-Bold').fontSize(8.6).text(
        `${ad.brandName} — ${ad.headline}`.slice(0, 88),
        56,
        y + 7,
        { width: 483 }
      );
      doc.fillColor(COLORS.slate600).font('Helvetica').fontSize(7.6).text(
        `Platform: ${ad.platform}  |  Format: ${ad.creativeFormat || 'N/A'}  |  CTA: ${ad.cta || 'N/A'}  |  Category: ${ad.analysis?.messageCategory || ad.category || 'N/A'}`,
        56,
        y + 21,
        { width: 483 }
      );
      doc.y = y + 44;
    });
  }

  // Footer with page numbers
  const pages = doc.bufferedPageRange();
  for (let i = 0; i < pages.count; i++) {
    doc.switchToPage(i);
    doc.moveTo(48, 782).lineTo(547, 782).strokeColor(COLORS.slate200).lineWidth(0.5).stroke();
    doc.fillColor(COLORS.slate400).font('Helvetica').fontSize(7.5).text(
      'AdScope — Advertising Research & Analysis Platform  |  Confidential Research Output',
      48,
      790,
      { width: 380 }
    );
    doc.text(`Page ${i + 1} of ${pages.count}`, 447, 790, { width: 100, align: 'right' });
  }

  doc.end();
}

module.exports = { streamReportPdf };
