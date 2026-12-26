import { useEffect, useState, useCallback } from 'react';
import { FileText, Download, Plus, Trash2, Loader2 } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatDate } from '../utils/constants';

const REPORT_TYPES = [
  { id: 'competitor_analysis', label: 'Competitor Analysis Report', desc: 'In-depth messaging, formats, offers & strategic interpretations.' },
  { id: 'ad_summary', label: 'Advertisement Summary Report', desc: 'Executive overview of all collected advertisements in range.' },
  { id: 'brand_comparison', label: 'Brand Comparison Report', desc: 'Side-by-side matrix comparing two or more selected brands.' },
];

export default function ReportsPage() {
  const [reports, setReports] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const [form, setForm] = useState({
    title: 'Q4 Competitor Advertising Intelligence Report',
    reportType: 'competitor_analysis',
    brands: [],
    dateFrom: '',
    dateTo: '',
    notes: '',
  });

  const { showToast } = useToast();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [repRes, adsRes] = await Promise.all([
        api.get('/reports'),
        api.get('/ads', { params: { limit: 1 } }),
      ]);
      setReports(repRes.data.reports || []);
      setBrands(adsRes.data.facets?.brands || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleBrand = (b) => {
    setForm((prev) => ({
      ...prev,
      brands: prev.brands.includes(b) ? prev.brands.filter((x) => x !== b) : [...prev.brands, b],
    }));
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      await api.post('/reports', form);
      showToast('Report generated and ready for PDF download.');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadPdf = async (report) => {
    setDownloadingId(report._id);
    try {
      const res = await api.get(`/reports/${report._id}/pdf`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${report.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast('PDF report downloaded.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this saved report?')) return;
    try {
      await api.delete(`/reports/${id}`);
      showToast('Report deleted.');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          PDF Reports
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Generate professional, downloadable PDF reports with measured statistics and clearly labeled NLP interpretations.
        </p>
      </div>

      {/* Generator Card */}
      <form onSubmit={handleGenerate} className="card p-6 space-y-5">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-lg font-bold text-slate-900">Generate New Report</h2>
          <p className="text-xs text-slate-500">Choose report type, optionally scope to specific brands or dates, and generate a PDF snapshot.</p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {REPORT_TYPES.map((rt) => (
            <button
              type="button"
              key={rt.id}
              onClick={() => setForm({ ...form, reportType: rt.id })}
              className={`rounded-xl border p-4 text-left transition ${
                form.reportType === rt.id
                  ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-500/30'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <p className="text-sm font-bold text-slate-900">{rt.label}</p>
              <p className="mt-1 text-xs text-slate-500">{rt.desc}</p>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-1">
            <label className="label">Report Title *</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input" required />
          </div>
          <div>
            <label className="label">Date From (Optional)</label>
            <input type="date" value={form.dateFrom} onChange={(e) => setForm({ ...form, dateFrom: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label">Date To (Optional)</label>
            <input type="date" value={form.dateTo} onChange={(e) => setForm({ ...form, dateTo: e.target.value })} className="input" />
          </div>
        </div>

        {brands.length > 0 && (
          <div>
            <label className="label">Filter by Brands (leave empty to include all brands)</label>
            <div className="flex flex-wrap gap-2">
              {brands.map((b) => (
                <button
                  type="button"
                  key={b}
                  onClick={() => toggleBrand(b)}
                  className={`rounded-full px-3 py-1 text-xs font-medium ring-1 transition ${
                    form.brands.includes(b)
                      ? 'bg-violet-600 text-white ring-violet-600'
                      : 'bg-slate-50 text-slate-600 ring-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="label">Executive Summary Notes (Included in PDF)</label>
          <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input resize-none" placeholder="Key context or research question addressed by this report..." />
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button type="submit" disabled={generating} className="btn-primary">
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Generate Report
          </button>
        </div>
      </form>

      {/* Saved Reports */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Generated Reports History</h2>
        {loading ? (
          <LoadingSpinner label="Loading reports..." />
        ) : reports.length === 0 ? (
          <EmptyState icon={FileText} title="No reports generated yet" description="Use the generator above to build your first PDF advertising research report." />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {reports.map((rep) => (
              <div key={rep._id} className="card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant="violet">{rep.reportType.replace(/_/g, ' ')}</Badge>
                    <span className="text-xs text-slate-400">{formatDate(rep.createdAt)}</span>
                  </div>
                  <h3 className="mt-2.5 text-base font-bold text-slate-900">{rep.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {rep.adCount} ads &middot; {rep.summaryStats?.uniqueBrands || rep.brands?.length || 0} brand(s) &middot; Top Platform: {rep.summaryStats?.topPlatform || 'N/A'}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(rep.brands || []).slice(0, 5).map((b) => <Badge key={b} variant="slate">{b}</Badge>)}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <button onClick={() => handleDownloadPdf(rep)} disabled={downloadingId === rep._id} className="btn-primary py-2 text-xs">
                    {downloadingId === rep._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                    Download PDF
                  </button>
                  <button onClick={() => handleDelete(rep._id)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete report">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
