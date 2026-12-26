import { useEffect, useState } from 'react';
import { Globe, Sparkles, Loader2, ExternalLink, Download, Search, Plug, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Badge from '../Badge';
import LoadingSpinner from '../LoadingSpinner';

export default function ApiIntegrationTab({ onImported }) {
  const { showToast } = useToast();
  const [providers, setProviders] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(true);
  const [selectedId, setSelectedId] = useState('');
  const [config, setConfig] = useState({});
  const [previewAds, setPreviewAds] = useState(null);
  const [fetching, setFetching] = useState(false);
  const [importing, setImporting] = useState(false);
  const [autoAnalyze, setAutoAnalyze] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/ads/integrations');
        const list = data.providers || [];
        setProviders(list);
        if (list.length > 0) {
          selectProvider(list[0]);
        }
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoadingProviders(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectProvider = (provider) => {
    setSelectedId(provider.id);
    setPreviewAds(null);
    const defaults = {};
    (provider.fields || []).forEach((f) => {
      defaults[f.name] = f.defaultValue ?? '';
    });
    setConfig(defaults);
  };

  const selected = providers.find((p) => p.id === selectedId);

  const handlePreview = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setFetching(true);
    setPreviewAds(null);
    try {
      const { data } = await api.post(`/ads/integrations/${selected.id}/preview`, config);
      setPreviewAds(data.ads || []);
      showToast(`Fetched ${data.count} advertisement(s) for preview.`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setFetching(false);
    }
  };

  const handleImport = async () => {
    if (!selected) return;
    setImporting(true);
    try {
      const { data } = await api.post(`/ads/integrations/${selected.id}/import`, {
        ...config,
        ads: previewAds || undefined,
        autoAnalyze,
      });
      showToast(data.message);
      setPreviewAds(null);
      onImported?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setImporting(false);
    }
  };

  if (loadingProviders) return <LoadingSpinner label="Loading authorized API providers..." />;

  const statusBadge = (st, envOk) => {
    if (envOk) return <Badge variant="emerald">Configured via .env</Badge>;
    if (st === 'ready') return <Badge variant="blue">Ready</Badge>;
    if (st === 'requires_token') return <Badge variant="amber">Token Required</Badge>;
    return <Badge variant="slate">Extensible / CSV Export</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Provider Registry Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {providers.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => selectProvider(p)}
            className={`card p-5 text-left transition ${
              selectedId === p.id ? 'ring-2 ring-blue-500 border-blue-300 bg-blue-50/30' : 'hover:shadow-soft'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
                <Plug className="h-4 w-4" />
              </div>
              {statusBadge(p.status, p.envConfigured)}
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900">{p.name}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">{p.description}</p>
            <p className="mt-3 text-[11px] font-medium text-slate-400">Auth: {p.authType}</p>
          </button>
        ))}
      </div>

      {/* Selected Provider Configuration */}
      {selected && (
        <div className="card p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{selected.name}</h2>
              <p className="text-sm text-slate-500">{selected.description}</p>
            </div>
            {selected.docsUrl && (
              <a
                href={selected.docsUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary py-2 text-xs"
              >
                API Docs <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {selected.fields?.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
              This adapter slot demonstrates AdScope&rsquo;s extensible provider registry (`server/src/services/integrations/`).
              New official advertising APIs can be added by extending <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs">BaseAdProvider</code> and registering it in <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs">providerRegistry.js</code>.
              For Google Ads Transparency data today, export authorized BigQuery results to CSV and upload in the <strong>CSV Import</strong> tab.
            </div>
          ) : (
            <form onSubmit={handlePreview} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {selected.fields.map((field) => (
                  <div key={field.name} className={field.type === 'url' || field.type === 'password' ? 'md:col-span-2' : ''}>
                    <label className="label">
                      {field.label} {field.required ? '*' : ''}
                    </label>
                    <input
                      type={field.type}
                      value={config[field.name] ?? ''}
                      onChange={(e) => setConfig((prev) => ({ ...prev, [field.name]: e.target.value }))}
                      className="input"
                      placeholder={field.placeholder || ''}
                      required={field.required}
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                <label className="flex items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={autoAnalyze}
                    onChange={(e) => setAutoAnalyze(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-violet-600"
                  />
                  <Sparkles className="h-4 w-4 text-violet-600" />
                  Auto-analyze imported ads with Python NLP engine
                </label>
                <div className="flex flex-wrap gap-2.5">
                  <button type="submit" disabled={fetching} className="btn-secondary">
                    {fetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                    Fetch Preview
                  </button>
                  <button type="button" onClick={handleImport} disabled={importing} className="btn-primary">
                    {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                    {previewAds ? `Import ${previewAds.length} Previewed Ad(s)` : 'Fetch & Import'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* API Preview Table */}
          {previewAds && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Previewing {previewAds.length} record(s) from {selected.name}
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Brand</th>
                      <th className="px-4 py-2.5">Headline</th>
                      <th className="px-4 py-2.5">Platform</th>
                      <th className="px-4 py-2.5">Creative</th>
                      <th className="px-4 py-2.5">CTA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {previewAds.map((ad, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-2.5 font-semibold text-slate-900">{ad.brand}</td>
                        <td className="max-w-xs truncate px-4 py-2.5 text-slate-700">{ad.headline}</td>
                        <td className="px-4 py-2.5"><Badge variant="slate">{ad.platform}</Badge></td>
                        <td className="px-4 py-2.5 text-slate-500">{ad.creativeType}</td>
                        <td className="px-4 py-2.5 text-blue-700">{ad.callToAction || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
