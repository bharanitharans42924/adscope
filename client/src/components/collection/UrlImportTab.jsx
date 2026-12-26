import { useState } from 'react';
import { Link2, Search, ShieldAlert, CheckCircle2, Loader2, ArrowRight, Sparkles } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Badge from '../Badge';
import { PLATFORMS, CREATIVE_FORMATS } from '../../utils/constants';

export default function UrlImportTab({ onFallbackToManual, onSaved }) {
  const { showToast } = useToast();
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [autoAnalyze, setAutoAnalyze] = useState(true);

  const handleFetch = async (e) => {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setResult(null);
    setDraft(null);
    try {
      const { data } = await api.post('/ads/import/url/preview', { url: url.trim() });
      setResult(data);
      if (data.status === 'ok' && data.extracted) {
        setDraft(data.extracted);
        showToast('Public metadata extracted. Review before saving.');
      } else {
        showToast('Automated retrieval not permitted for this URL. You can enter details manually.', 'info');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDraft = async (e) => {
    e.preventDefault();
    if (!draft?.brand?.trim() || !draft?.headline?.trim()) {
      showToast('Brand and headline are required before saving.', 'error');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.post('/ads', {
        ...draft,
        source: 'url_import',
        autoAnalyze,
      });
      showToast(data.analyzed ? 'URL advertisement saved and NLP-analyzed!' : 'URL advertisement saved.');
      setUrl('');
      setResult(null);
      setDraft(null);
      onSaved?.(data.ad);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card p-6 space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Permitted Public URL Import</h2>
            <p className="text-sm text-slate-500">
              Retrieves standard OpenGraph/HTML metadata only where automated access is permitted by robots.txt and public HTTP headers.
            </p>
          </div>
          <Badge variant="emerald">Robots.txt &amp; Gate Compliant</Badge>
        </div>
      </div>

      <form onSubmit={handleFetch} className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="input pl-10"
            placeholder="https://example.com/campaign-landing-page"
            required
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary shrink-0 px-6">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Retrieve Metadata
        </button>
      </form>

      {/* Blocked / Auth Required / Error Notice */}
      {result && result.status !== 'ok' && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-amber-950">
                  {result.status === 'blocked' ? 'Automated Access Not Permitted' : 'Unable to Retrieve URL'}
                </h3>
                {result.reason && <Badge variant="amber">{result.reason.replace(/_/g, ' ')}</Badge>}
              </div>
              <p className="text-sm leading-relaxed text-amber-900">{result.message}</p>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2.5 border-t border-amber-200/70 pt-3">
            <button
              type="button"
              onClick={() => onFallbackToManual?.(result.suggested || { sourceAdUrl: url })}
              className="btn-primary py-2 text-xs"
            >
              Enter Information Manually
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Extracted Review Form */}
      {draft && (
        <form onSubmit={handleSaveDraft} className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Public Metadata Retrieved — Review &amp; Save
          </div>

          {draft.imageUrl && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-2">
              <img src={draft.imageUrl} alt="Extracted preview" className="max-h-48 mx-auto rounded-lg object-contain" />
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="label">Brand *</label>
              <input value={draft.brand} onChange={(e) => setDraft({ ...draft, brand: e.target.value })} className="input" required />
            </div>
            <div>
              <label className="label">Platform</label>
              <select value={draft.platform} onChange={(e) => setDraft({ ...draft, platform: e.target.value })} className="input">
                {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Creative Type</label>
              <select value={draft.creativeType} onChange={(e) => setDraft({ ...draft, creativeType: e.target.value })} className="input">
                {CREATIVE_FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Headline *</label>
            <input value={draft.headline} onChange={(e) => setDraft({ ...draft, headline: e.target.value })} className="input" required />
          </div>

          <div>
            <label className="label">Description</label>
            <input value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="input" />
          </div>

          <div>
            <label className="label">Main Ad Copy</label>
            <textarea rows={3} value={draft.adCopy} onChange={(e) => setDraft({ ...draft, adCopy: e.target.value })} className="input resize-none" />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="label">CTA</label>
              <input value={draft.callToAction} onChange={(e) => setDraft({ ...draft, callToAction: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Product Category</label>
              <input value={draft.productCategory} onChange={(e) => setDraft({ ...draft, productCategory: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">Publication Date</label>
              <input type="date" value={draft.publishedAt} onChange={(e) => setDraft({ ...draft, publishedAt: e.target.value })} className="input" />
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 border-t border-emerald-200/70 pt-3 sm:flex-row sm:items-center">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={autoAnalyze} onChange={(e) => setAutoAnalyze(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-violet-600" />
              <Sparkles className="h-4 w-4 text-violet-600" />
              Analyze with Python NLP engine on save
            </label>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Advertisement
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
