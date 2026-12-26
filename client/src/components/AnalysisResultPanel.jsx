import {
  Sparkles,
  Target,
  Tag,
  Users,
  Layers,
  ShieldCheck,
  Info,
  FileText,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import Badge from './Badge';

export default function AnalysisResultPanel({ analysis, verifiedAd = null, compact = false }) {
  if (!analysis?.messageCategory) return null;

  const confidencePct = Math.round((analysis.categoryConfidence || 0) * 100);
  const summary = analysis.summary || {};
  const audienceItems = Array.isArray(analysis.targetAudienceIndicators)
    ? analysis.targetAudienceIndicators
    : [];
  const offers = analysis.offerAnalysis?.detectedOffers || [];
  const benefits = analysis.productBenefits || [];
  const probs = analysis.categoryProbabilities || [];
  const topTerms = analysis.topContributingTerms || [];
  const creative = analysis.creativeFormatAnalysis || {};
  const cta = analysis.ctaAnalysis || {};
  const headline = analysis.headlineAnalysis || {};
  const copy = analysis.copyAnalysis || {};
  const sentiment = analysis.sentiment || {};

  return (
    <div className={compact ? 'space-y-4' : 'space-y-5'}>
      {/* Clear separation banner: Model Predictions vs Verified Info */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-200 bg-violet-50/70 px-4 py-2.5 text-xs text-violet-900">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 shrink-0 text-violet-600" />
          <span>
            <strong>Automated Model Prediction</strong> &middot; {analysis.engine || 'AdScope Python NLP Engine'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200">
            <ShieldCheck className="h-3 w-3" /> Verified Metadata
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-violet-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
            Model Prediction
          </span>
        </div>
      </div>

      {/* Primary Classification & Confidence */}
      <div className="card overflow-hidden border-violet-200/80 bg-gradient-to-br from-violet-50/80 via-white to-blue-50/60 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-violet-700">
              Marketing Message Classification (Predicted)
            </p>
            <h3 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
              {analysis.messageCategory}
            </h3>
            {topTerms.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500">Top contributing terms:</span>
                {topTerms.map((term) => (
                  <span
                    key={term}
                    className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-violet-700 ring-1 ring-violet-200"
                  >
                    {term}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="shrink-0 rounded-2xl bg-white px-4 py-3 text-center shadow-sm ring-1 ring-violet-100">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Confidence</p>
            <p className="text-2xl font-extrabold text-violet-700">{confidencePct}%</p>
            <p className="text-[10px] text-slate-400">Model score</p>
          </div>
        </div>

        {/* Probability bars */}
        {probs.length > 0 && (
          <div className="mt-5 space-y-2 border-t border-violet-100/80 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Category Probability Breakdown
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {probs.slice(0, 4).map((p, idx) => {
                const pct = Math.round((p.score || 0) * 100);
                return (
                  <div key={p.category} className="rounded-xl bg-white/90 px-3 py-2 ring-1 ring-slate-200/70">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className={`truncate font-medium ${idx === 0 ? 'text-slate-900 font-semibold' : 'text-slate-600'}`}>
                        {p.category}
                      </span>
                      <span className="ml-2 font-bold text-slate-900">{pct}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${idx === 0 ? 'bg-gradient-to-r from-blue-600 to-violet-600' : 'bg-slate-300'}`}
                        style={{ width: `${Math.max(pct, 2)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 5-Part Advertisement Summary */}
      <div className="card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileText className="h-4 w-4 text-blue-600" />
            Advertisement Summary
          </h4>
          <Badge variant="violet">AI / NLP Generated</Badge>
        </div>

        <p className="rounded-xl bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700 border border-slate-100">
          {summary.text || analysis.interpretation}
        </p>

        <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-100 bg-white p-3">
            <p className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">Main Message</p>
            <p className="mt-1 font-medium text-slate-800">{summary.mainMessage || analysis.messageCategory}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-white p-3">
            <p className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">Product Benefits</p>
            <p className="mt-1 font-medium text-slate-800">{summary.productBenefits || 'None explicitly stated'}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-white p-3">
            <p className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">Promotional Offer</p>
            <p className="mt-1 font-medium text-slate-800">{summary.promotionalOffer || analysis.offerAnalysis?.primaryOffer || 'None'}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-white p-3">
            <p className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">CTA</p>
            <p className="mt-1 font-medium text-slate-800">{summary.cta || cta.detectedCta || 'Not detected'}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-white p-3 sm:col-span-2">
            <p className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">Marketing Approach</p>
            <p className="mt-1 font-medium text-slate-800">{summary.marketingApproach || `${analysis.messageCategory} (${sentiment.label || 'Neutral'})`}</p>
          </div>
        </div>
      </div>

      {/* Extraction Grid: CTA, Offer, Creative Classification, Headline & Copy */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* CTA Detection */}
        <div className="card p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Target className="h-4 w-4 text-blue-600" /> CTA Detection
            </h4>
            {cta.confidence !== undefined && (
              <Badge variant="blue">{Math.round((cta.confidence || 0) * 100)}% conf.</Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-extrabold text-slate-900">
              {cta.detectedCta || cta.category || 'Not detected'}
            </span>
            {cta.isUrgent && <Badge variant="rose">Urgent</Badge>}
          </div>
          <p className="text-xs text-slate-500">
            {cta.matchedFrom || 'Rule-based detection'}
            {cta.matchedPhrase ? ` · matched "${cta.matchedPhrase}"` : ''}
          </p>
          <p className="text-xs text-slate-600">
            Strength Score: <strong className="text-slate-900">{cta.strengthScore ?? 0}/100</strong>
          </p>
        </div>

        {/* Offer Extraction */}
        <div className="card p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Tag className="h-4 w-4 text-amber-600" /> Offer Extraction
            </h4>
            <Badge variant={analysis.offerAnalysis?.hasOffer ? 'emerald' : 'slate'}>
              {analysis.offerAnalysis?.hasOffer ? `${offers.length} detected` : 'None found'}
            </Badge>
          </div>
          {offers.length > 0 ? (
            <div className="space-y-1.5">
              {offers.map((o, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 rounded-lg bg-amber-50/80 px-3 py-1.5 text-xs">
                  <span className="font-semibold text-amber-950">{o.type}</span>
                  <span className="truncate text-amber-800">&ldquo;{o.evidence}&rdquo;</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 leading-relaxed">
              {analysis.offerAnalysis?.summary || 'No percentage discount, free shipping, limited-time offer, BOGO, or free trial detected.'}
            </p>
          )}
        </div>

        {/* Creative Classification (Metadata-Only) */}
        <div className="card p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Layers className="h-4 w-4 text-violet-600" /> Creative Classification
            </h4>
            <Badge variant="violet">{creative.format || 'Text-based'}</Badge>
          </div>
          <p className="text-xs text-slate-700">
            <strong>Source:</strong> {creative.source || 'Provided metadata'}
            {creative.confidence !== undefined && (
              <span className="text-slate-500"> ({Math.round(creative.confidence * 100)}% conf.)</span>
            )}
          </p>
          <p className="flex items-start gap-1.5 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-500 border border-slate-100">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              {creative.transparencyNote ||
                'Classified from supplied metadata and media URL presence only. No image/video pixel content analysis was performed.'}
            </span>
          </p>
        </div>

        {/* Headline, Copy & Sentiment */}
        <div className="card p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-slate-900">Headline, Copy &amp; Sentiment</h4>
            <Badge variant={sentiment.label === 'Positive' ? 'emerald' : 'amber'}>
              {sentiment.label || 'Neutral'} ({sentiment.score ?? 0})
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-slate-50 p-2">
              <p className="text-slate-400">Headline Score</p>
              <p className="font-bold text-slate-900">{headline.clarityScore ?? 0}/100</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2">
              <p className="text-slate-400">Copy Readability</p>
              <p className="font-bold text-slate-900">{copy.readability || '—'}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(headline.hooks || []).map((h) => (
              <Badge key={h} variant="blue">{h}</Badge>
            ))}
          </div>
          {copy.wordCount !== undefined && (
            <p className="text-[11px] text-slate-500">
              {headline.wordCount || 0} headline words &middot; {copy.wordCount} body words ({copy.lengthBucket})
            </p>
          )}
        </div>
      </div>

      {/* Audience Indicators & Product Benefits */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Users className="h-4 w-4 text-violet-600" /> Audience Indicators
            </h4>
            <Badge variant="slate">Text Cues Only</Badge>
          </div>
          <div className="space-y-2">
            {audienceItems.map((aud, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 rounded-lg bg-violet-50/70 px-3 py-2 text-xs">
                <span className="font-semibold text-violet-950">{aud.segment}</span>
                <span className="truncate text-violet-700">&ldquo;{aud.evidence}&rdquo;</span>
              </div>
            ))}
          </div>
          <p className="flex items-start gap-1.5 text-[11px] text-slate-500">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span>
              {analysis.audienceDisclaimer ||
                'Language-based indicators inferred strictly from ad text. Actual audience demographics cannot be verified without source platform data.'}
            </span>
          </p>
        </div>

        <div className="card p-5 space-y-3">
          <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Detected Product Benefits
          </h4>
          {benefits.length > 0 ? (
            <div className="space-y-2">
              {benefits.map((b, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 rounded-lg bg-emerald-50/70 px-3 py-2 text-xs">
                  <span className="font-semibold text-emerald-950">{b.benefit}</span>
                  <span className="truncate text-emerald-700">&ldquo;{b.evidence}&rdquo;</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No explicit product benefit phrases detected in this copy.</p>
          )}
          {analysis.keywords?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {analysis.keywords.slice(0, 8).map((kw) => (
                <span key={kw} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  #{kw}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Optional Verified vs. Predicted Reference Strip */}
      {verifiedAd && (
        <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-4 text-xs">
          <p className="mb-2 flex items-center gap-1.5 font-bold uppercase tracking-wider text-blue-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified Advertisement Information (Source Record)
          </p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4 text-slate-700">
            <div><span className="text-slate-400">Brand:</span> <strong>{verifiedAd.brand || verifiedAd.brandName}</strong></div>
            <div><span className="text-slate-400">Platform:</span> <strong>{verifiedAd.platform}</strong></div>
            <div><span className="text-slate-400">Creative Field:</span> <strong>{verifiedAd.creativeType || verifiedAd.creativeFormat || 'Not provided'}</strong></div>
            <div><span className="text-slate-400">CTA Field:</span> <strong>{verifiedAd.callToAction || verifiedAd.cta || 'Not provided'}</strong></div>
          </div>
        </div>
      )}
    </div>
  );
}
