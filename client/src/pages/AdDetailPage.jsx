import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  Loader2,
  Pencil,
  Trash2,
  ExternalLink,
  ShieldCheck,
  Image as ImageIcon,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import AdFormModal from '../components/AdFormModal';
import AnalysisResultPanel from '../components/AnalysisResultPanel';
import { formatDate } from '../utils/constants';

export default function AdDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [ad, setAd] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [analysisError, setAnalysisError] = useState('');

  const loadAd = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/ads/${id}`);
      setAd(data.ad);
    } catch (err) {
      showToast(err.message, 'error');
      setAd(null);
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadAd();
  }, [loadAd]);

  const handleAnalyse = async () => {
    if (!ad) return;
    setAnalyzing(true);
    setAnalysisError('');
    try {
      const { data } = await api.post(`/analysis/${ad._id}`);
      setAd(data.ad);
      showToast(`Analysis complete: ${data.analysis.messageCategory} (${Math.round((data.analysis.categoryConfidence || 0) * 100)}% conf.)`);
    } catch (err) {
      setAnalysisError(err.message);
      showToast(err.message, 'error');
      // Refresh status from backend
      try {
        const statusRes = await api.get(`/analysis/${ad._id}/status`);
        setAd((prev) => (prev ? { ...prev, analysisStatus: statusRes.data.analysisStatus } : prev));
      } catch {
        // ignore secondary error
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async () => {
    if (!ad || !window.confirm(`Delete advertisement "${ad.headline}" from ${ad.brand || ad.brandName}?`)) return;
    try {
      await api.delete(`/ads/${ad._id}`);
      showToast('Advertisement deleted.');
      navigate('/library');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading advertisement details..." />;

  if (!ad) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Advertisement not found"
        description="This record may have been deleted or does not belong to your workspace."
        action={
          <button onClick={() => navigate('/library')} className="btn-primary">
            <ArrowLeft className="h-4 w-4" /> Back to Library
          </button>
        }
      />
    );
  }

  const brand = ad.brand || ad.brandName || 'Unknown Brand';
  const creativeType = ad.creativeType || ad.creativeFormat || 'Not specified';
  const ctaText = ad.callToAction || ad.cta || 'Not provided';
  const status = ad.analysisStatus || (ad.isAnalyzed ? 'analyzed' : 'pending');
  const statusBadgeVariant = status === 'analyzed' ? 'emerald' : status === 'failed' ? 'rose' : 'amber';

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <button
            onClick={() => navigate('/library')}
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            title="Back to Library"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{brand}</h1>
              <Badge variant="slate">{ad.platform}</Badge>
              <Badge variant={statusBadgeVariant}>
                {status === 'analyzed' && <CheckCircle2 className="h-3 w-3" />}
                {status === 'failed' && <AlertCircle className="h-3 w-3" />}
                {status === 'pending' && <Clock className="h-3 w-3" />}
                Status: {status}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-slate-500">{ad.headline}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button onClick={() => setEditOpen(true)} className="btn-secondary">
            <Pencil className="h-4 w-4" /> Edit
          </button>
          <button onClick={handleDelete} className="btn-danger">
            <Trash2 className="h-4 w-4" /> Delete
          </button>
          <button onClick={handleAnalyse} disabled={analyzing} className="btn-primary px-5">
            {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {analyzing ? 'Analysing...' : 'Analyse Advertisement'}
          </button>
        </div>
      </div>

      {/* Verified Source Information Card */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-blue-50/50 px-6 py-3.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-800">
            <ShieldCheck className="h-4 w-4 text-blue-600" />
            Verified Advertisement Information (Stored Source Data)
          </div>
          <Badge variant="blue">Source: {ad.source || ad.sourceType || 'manual'}</Badge>
        </div>

        <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
          {/* Creative Media */}
          <div className="lg:col-span-4">
            {ad.imageUrl ? (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                <img src={ad.imageUrl} alt={ad.headline} className="max-h-72 w-full rounded-lg object-contain" />
              </div>
            ) : (
              <div className="flex h-52 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
                <ImageIcon className="mb-2 h-8 w-8" />
                <p className="text-xs font-medium">No creative media uploaded</p>
                <p className="mt-0.5 text-[11px]">Metadata-only classification applies</p>
              </div>
            )}
          </div>

          {/* Copy & Metadata */}
          <div className="space-y-4 lg:col-span-8">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Headline</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{ad.headline}</p>
            </div>

            {ad.description && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Description</p>
                <p className="mt-1 text-sm text-slate-700">{ad.description}</p>
              </div>
            )}

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Main Advertising Text</p>
              <p className="mt-1 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 border border-slate-100 whitespace-pre-line">
                {ad.adCopy || 'No main advertising copy was stored for this record.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200/80 p-3">
                <p className="text-slate-400">CTA Field</p>
                <p className="mt-0.5 font-bold text-blue-700">{ctaText}</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 p-3">
                <p className="text-slate-400">Creative Type</p>
                <p className="mt-0.5 font-bold text-slate-900">{creativeType}</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 p-3">
                <p className="text-slate-400">Product Category</p>
                <p className="mt-0.5 font-bold text-slate-900">{ad.productCategory || ad.category || 'General'}</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 p-3">
                <p className="text-slate-400 inline-flex items-center gap-1"><Calendar className="h-3 w-3" /> Published</p>
                <p className="mt-0.5 font-bold text-slate-900">{formatDate(ad.publishedAt || ad.publicationDate)}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500">
              <span>Collected: <strong className="text-slate-700">{formatDate(ad.collectedAt || ad.createdAt)}</strong></span>
              {ad.destinationUrl && (
                <a href={ad.destinationUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline">
                  Destination URL <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {ad.sourceAdUrl && (
                <a href={ad.sourceAdUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline">
                  Source Reference <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Error Notice */}
      {analysisError && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <p className="font-bold">Analysis Failed</p>
            <p className="mt-0.5">{analysisError}</p>
          </div>
        </div>
      )}

      {/* AI / NLP Analysis Results */}
      {ad.isAnalyzed && ad.analysis?.messageCategory ? (
        <AnalysisResultPanel analysis={ad.analysis} verifiedAd={ad} />
      ) : (
        <div className="card p-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
            <Sparkles className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Ready for AI-Powered Analysis</h3>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-500">
            Click <strong>Analyse Advertisement</strong> to classify the marketing message, detect CTAs and promotional offers,
            extract language-based audience cues, and generate an explainable summary using the Python NLP engine.
          </p>
          <button onClick={handleAnalyse} disabled={analyzing} className="btn-primary mt-5 px-6">
            {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Analyse Advertisement
          </button>
        </div>
      )}

      <AdFormModal open={editOpen} initialAd={ad} onClose={() => setEditOpen(false)} onSaved={loadAd} />
    </div>
  );
}
