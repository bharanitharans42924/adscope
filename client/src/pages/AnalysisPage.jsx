import { useEffect, useState, useCallback } from 'react';
import { Sparkles, Play, Loader2, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import AnalysisResultPanel from '../components/AnalysisResultPanel';
import { PLATFORMS, CREATIVE_FORMATS } from '../utils/constants';

export default function AnalysisPage() {
  const [status, setStatus] = useState(null);
  const [ads, setAds] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [batching, setBatching] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [mode, setMode] = useState('saved');

  const [sandbox, setSandbox] = useState({
    brand: 'NovaCloud',
    platform: 'LinkedIn',
    creativeType: 'Static Image',
    headline: 'Cut Cloud Bills by 40% in Minutes',
    description: 'Automated FinOps optimization for engineering teams',
    adCopy: 'Trusted by over 12,000 teams worldwide. Automate idle cloud shutdowns with SOC 2 security and start your 14-day free trial today.',
    callToAction: 'Start Free Trial',
  });

  const { showToast } = useToast();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, adsRes] = await Promise.all([
        api.get('/analysis/status'),
        api.get('/ads', { params: { limit: 100, sort: 'recently_added' } }),
      ]);
      setStatus(statusRes.data);
      const list = adsRes.data.ads || [];
      setAds(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0]._id);
        if (list[0].isAnalyzed && list[0].analysis?.messageCategory) {
          setAnalysis(list[0].analysis);
        }
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSelectAd = (id) => {
    setSelectedId(id);
    const ad = ads.find((a) => a._id === id);
    setAnalysis(ad?.isAnalyzed && ad.analysis?.messageCategory ? ad.analysis : null);
  };

  const handleAnalyzeSelected = async () => {
    if (!selectedId) return;
    setAnalyzing(true);
    try {
      const { data } = await api.post(`/analysis/${selectedId}`);
      setAnalysis(data.analysis);
      setAds((prev) => prev.map((a) => (a._id === selectedId ? data.ad : a)));
      showToast(`Analysed: ${data.analysis.messageCategory}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAnalyzeSandbox = async (e) => {
    e.preventDefault();
    setAnalyzing(true);
    try {
      const { data } = await api.post('/analysis/preview', sandbox);
      setAnalysis(data.analysis);
      showToast('Live NLP analysis complete.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleBatchAnalyze = async (onlyUnanalyzed) => {
    setBatching(true);
    try {
      const { data } = await api.post('/analysis/batch', { onlyUnanalyzed });
      showToast(data.message);
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBatching(false);
    }
  };

  const selectedAd = ads.find((a) => a._id === selectedId);
  const unanalyzedCount = ads.filter((a) => !a.isAnalyzed).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            AI Advertisement Analysis Engine
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Explainable Python NLP classification across 9 message categories, CTA detection, offer extraction, audience cues, and structured summaries.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {status && (
            <Badge variant={status.online ? 'emerald' : 'amber'} className="py-1 px-3">
              {status.online ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
              {status.online ? `${status.model} (${status.trainingSamples} samples)` : 'Python Engine Offline'}
            </Badge>
          )}
          <button onClick={() => handleBatchAnalyze(true)} disabled={batching || unanalyzedCount === 0} className="btn-secondary">
            {batching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Analyse Pending ({unanalyzedCount})
          </button>
          <button onClick={() => handleBatchAnalyze(false)} disabled={batching || ads.length === 0} className="btn-primary">
            {batching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Batch Analyse All
          </button>
        </div>
      </div>

      {/* Mode Switch */}
      <div className="flex max-w-md gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
        <button
          onClick={() => setMode('saved')}
          className={`flex-1 rounded-xl py-2 text-sm font-semibold transition ${mode === 'saved' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          Saved Library Ads
        </button>
        <button
          onClick={() => setMode('sandbox')}
          className={`flex-1 rounded-xl py-2 text-sm font-semibold transition ${mode === 'sandbox' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          Live Copy Tester
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Connecting to Python NLP engine..." />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Input Column */}
          <div className="card p-6 xl:col-span-4 h-fit">
            {mode === 'saved' ? (
              <div className="space-y-4">
                <div>
                  <label className="label">Select Advertisement</label>
                  <select value={selectedId} onChange={(e) => handleSelectAd(e.target.value)} className="input">
                    {ads.length === 0 && <option value="">No ads in library</option>}
                    {ads.map((a) => (
                      <option key={a._id} value={a._id}>
                        {(a.brand || a.brandName)} — {a.headline.slice(0, 44)} {a.isAnalyzed ? '✓' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedAd && (
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{selectedAd.brand || selectedAd.brandName}</span>
                      <Badge variant="slate">{selectedAd.platform}</Badge>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Headline</p>
                      <p className="font-semibold text-slate-800">{selectedAd.headline}</p>
                    </div>
                    {selectedAd.description && (
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Description</p>
                        <p className="text-xs text-slate-600">{selectedAd.description}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Main Ad Copy</p>
                      <p className="text-xs text-slate-600 leading-relaxed">{selectedAd.adCopy || 'No copy text recorded.'}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <Badge variant="blue">CTA: {selectedAd.callToAction || selectedAd.cta || 'None'}</Badge>
                      <Badge variant="slate">Creative: {selectedAd.creativeType || selectedAd.creativeFormat}</Badge>
                    </div>
                  </div>
                )}

                <button onClick={handleAnalyzeSelected} disabled={analyzing || !selectedId} className="btn-primary w-full py-3">
                  {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  Analyse Advertisement
                </button>
              </div>
            ) : (
              <form onSubmit={handleAnalyzeSandbox} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Brand</label>
                    <input value={sandbox.brand} onChange={(e) => setSandbox({ ...sandbox, brand: e.target.value })} className="input" />
                  </div>
                  <div>
                    <label className="label">Platform</label>
                    <select value={sandbox.platform} onChange={(e) => setSandbox({ ...sandbox, platform: e.target.value })} className="input">
                      {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="label">Headline *</label>
                  <input value={sandbox.headline} onChange={(e) => setSandbox({ ...sandbox, headline: e.target.value })} className="input" required />
                </div>
                <div>
                  <label className="label">Description</label>
                  <input value={sandbox.description} onChange={(e) => setSandbox({ ...sandbox, description: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="label">Main Ad Copy *</label>
                  <textarea rows={4} value={sandbox.adCopy} onChange={(e) => setSandbox({ ...sandbox, adCopy: e.target.value })} className="input resize-none" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">CTA</label>
                    <input value={sandbox.callToAction} onChange={(e) => setSandbox({ ...sandbox, callToAction: e.target.value })} className="input" />
                  </div>
                  <div>
                    <label className="label">Creative Metadata</label>
                    <select value={sandbox.creativeType} onChange={(e) => setSandbox({ ...sandbox, creativeType: e.target.value })} className="input">
                      <option value="">Not specified</option>
                      {CREATIVE_FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </div>
                </div>
                <button type="submit" disabled={analyzing} className="btn-primary w-full py-3">
                  {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  Analyse Advertisement
                </button>
              </form>
            )}
          </div>

          {/* Results Column */}
          <div className="xl:col-span-8">
            {analysis?.messageCategory ? (
              <AnalysisResultPanel
                analysis={analysis}
                verifiedAd={mode === 'saved' ? selectedAd : sandbox}
              />
            ) : (
              <div className="card flex min-h-[360px] flex-col items-center justify-center p-8 text-center">
                <Sparkles className="mb-3 h-10 w-10 text-violet-400" />
                <h3 className="text-lg font-bold text-slate-900">Ready to Analyse</h3>
                <p className="mt-1 max-w-md text-sm text-slate-500">
                  Click <strong>Analyse Advertisement</strong> to inspect classification probabilities, top contributing words,
                  CTA detection, promotional offers, language-based audience cues, metadata-only creative type, and summary.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
