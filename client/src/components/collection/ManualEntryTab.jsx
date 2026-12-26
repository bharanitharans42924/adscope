import { useEffect, useState } from 'react';
import { Upload, X, Sparkles, Loader2, Image as ImageIcon, ExternalLink, Calendar, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { PLATFORMS, CREATIVE_FORMATS } from '../../utils/constants';
import Badge from '../Badge';

const PRODUCT_CATEGORIES = [
  'General',
  'Cloud SaaS',
  'E-Commerce / Retail',
  'Fintech',
  'EdTech',
  'Health & Wellness',
  'Wearables & Fitness',
  'Food & Beverage',
  'Travel & Hospitality',
  'Sustainable Apparel',
  'Consumer Electronics',
  'B2B Services',
  'Real Estate',
  'Entertainment & Media',
];

export default function ManualEntryTab({ prefill = null, onClearPrefill, onSaved }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const makeInitial = () => ({
    brand: prefill?.brand || '',
    headline: prefill?.headline || '',
    description: prefill?.description || '',
    adCopy: prefill?.adCopy || '',
    platform: prefill?.platform || user?.preferences?.defaultPlatform || 'Meta (Facebook)',
    creativeType: prefill?.creativeType || 'Static Image',
    callToAction: prefill?.callToAction || '',
    productCategory: prefill?.productCategory || 'General',
    destinationUrl: prefill?.destinationUrl || '',
    sourceAdUrl: prefill?.sourceAdUrl || '',
    publishedAt: prefill?.publishedAt || new Date().toISOString().slice(0, 10),
    imageUrl: prefill?.imageUrl || '',
    notes: prefill?.notes || '',
    autoAnalyze: user?.preferences?.autoAnalyzeOnImport ?? true,
  });

  const [form, setForm] = useState(makeInitial);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(prefill?.imageUrl || '');
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (prefill) {
      setForm(makeInitial());
      setPreviewUrl(prefill.imageUrl || '');
      setImageFile(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const applyImageFile = (file) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      showToast('Only PNG, JPG, WEBP, or GIF images are allowed.', 'error');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      showToast('Image must be 6 MB or smaller.', 'error');
      return;
    }
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImageFile(null);
    setPreviewUrl('');
    setForm((prev) => ({ ...prev, imageUrl: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.brand.trim() || !form.headline.trim()) {
      showToast('Brand name and advertisement headline are required.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'imageUrl' && imageFile) return;
        fd.append(k, String(v ?? ''));
      });
      fd.append('source', prefill?.sourceAdUrl ? 'url_import' : 'manual');
      if (imageFile) fd.append('image', imageFile);

      const { data } = await api.post('/ads', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast(
        data.analyzed
          ? `Saved "${data.ad.headline}" and completed NLP analysis.`
          : `Saved "${data.ad.headline}" to library.`
      );
      onClearPrefill?.();
      setForm({
        ...makeInitial(),
        brand: '',
        headline: '',
        description: '',
        adCopy: '',
        callToAction: '',
        destinationUrl: '',
        sourceAdUrl: '',
        imageUrl: '',
        notes: '',
      });
      setImageFile(null);
      setPreviewUrl('');
      onSaved?.(data.ad);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Main Form */}
      <form onSubmit={handleSubmit} className="card p-6 space-y-5 xl:col-span-8">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Manual Advertisement Entry</h2>
            <p className="text-sm text-slate-500">Record structured advertisement copy, metadata, and creative imagery.</p>
          </div>
          {prefill && (
            <Badge variant="amber">
              Prefilled from URL Import
              <button type="button" onClick={onClearPrefill} className="ml-1 hover:text-amber-950">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Brand Name *</label>
            <input name="brand" value={form.brand} onChange={handleChange} className="input" placeholder="e.g. NovaCloud" required />
          </div>
          <div>
            <label className="label">Product Category</label>
            <input
              list="adscope-product-categories"
              name="productCategory"
              value={form.productCategory}
              onChange={handleChange}
              className="input"
              placeholder="e.g. Cloud SaaS"
            />
            <datalist id="adscope-product-categories">
              {PRODUCT_CATEGORIES.map((c) => <option key={c} value={c} />)}
            </datalist>
          </div>
        </div>

        <div>
          <label className="label">Advertisement Headline *</label>
          <input name="headline" value={form.headline} onChange={handleChange} className="input" placeholder="e.g. Cut Cloud Bills by 40% in Minutes" required />
        </div>

        <div>
          <label className="label">Advertisement Description</label>
          <input name="description" value={form.description} onChange={handleChange} className="input" placeholder="Short summary or link description displayed below the headline" />
        </div>

        <div>
          <label className="label">Main Ad Copy</label>
          <textarea
            name="adCopy"
            value={form.adCopy}
            onChange={handleChange}
            rows={4}
            className="input resize-none"
            placeholder="Full primary body text of the advertisement..."
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Platform *</label>
            <select name="platform" value={form.platform} onChange={handleChange} className="input">
              {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Creative Type</label>
            <select name="creativeType" value={form.creativeType} onChange={handleChange} className="input">
              {CREATIVE_FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Call to Action (CTA)</label>
            <input name="callToAction" value={form.callToAction} onChange={handleChange} className="input" placeholder="e.g. Start Free Trial" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Destination URL</label>
            <input type="url" name="destinationUrl" value={form.destinationUrl} onChange={handleChange} className="input" placeholder="https://brand.com/landing-page" />
          </div>
          <div>
            <label className="label">Publication Date</label>
            <input type="date" name="publishedAt" value={form.publishedAt} onChange={handleChange} className="input" />
          </div>
        </div>

        {/* Image Drop Zone + URL Fallback */}
        <div className="space-y-3">
          <label className="label">Advertisement Image Upload</label>
          <div
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              applyImageFile(e.dataTransfer.files?.[0]);
            }}
            className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-7 text-center transition ${
              dragActive ? 'border-blue-500 bg-blue-50/70' : 'border-slate-300 bg-slate-50/60 hover:border-blue-400'
            }`}
          >
            {previewUrl ? (
              <div className="relative w-full">
                <img src={previewUrl} alt="Creative preview" className="mx-auto max-h-48 rounded-xl object-contain" />
                <button
                  type="button"
                  onClick={clearImage}
                  className="absolute right-2 top-2 rounded-full bg-slate-900/75 p-1.5 text-white hover:bg-slate-900"
                  title="Remove image"
                >
                  <X className="h-4 w-4" />
                </button>
                {imageFile && <p className="mt-2 text-xs font-medium text-slate-600">{imageFile.name} ({(imageFile.size / 1024).toFixed(0)} KB)</p>}
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center">
                <Upload className="mb-2 h-8 w-8 text-blue-500" />
                <span className="text-sm font-semibold text-slate-800">Drop creative image here or click to browse</span>
                <span className="mt-1 text-xs text-slate-500">PNG, JPG, WEBP, GIF &middot; Max 6 MB</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => applyImageFile(e.target.files?.[0])}
                />
              </label>
            )}
          </div>
          {!imageFile && (
            <input
              type="url"
              name="imageUrl"
              value={form.imageUrl}
              onChange={(e) => { handleChange(e); setPreviewUrl(e.target.value); }}
              className="input text-xs"
              placeholder="Or paste a direct public image URL (https://.../ad-image.png)"
            />
          )}
        </div>

        <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
          <label className="flex items-center gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              name="autoAnalyze"
              checked={form.autoAnalyze}
              onChange={handleChange}
              className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
            />
            <Sparkles className="h-4 w-4 text-violet-600" />
            <span>Analyze automatically with Python NLP engine</span>
          </label>
          <button type="submit" disabled={submitting} className="btn-primary px-6">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Save Advertisement
          </button>
        </div>
      </form>

      {/* Live Preview Card */}
      <div className="space-y-4 xl:col-span-4">
        <div className="card sticky top-24 overflow-hidden">
          <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Live Ad Preview</span>
            <Badge variant="blue">{form.platform}</Badge>
          </div>
          <div className="p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-xs font-bold text-white">
                {(form.brand || 'AD').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">{form.brand || 'Brand Name'}</p>
                <p className="text-[11px] text-slate-400">Sponsored &middot; {form.creativeType}</p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-line">
              {form.adCopy || 'Your main ad copy will appear here as you type...'}
            </p>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              {previewUrl ? (
                <img src={previewUrl} alt="Ad preview" className="h-44 w-full object-cover" />
              ) : (
                <div className="flex h-36 flex-col items-center justify-center text-slate-400">
                  <ImageIcon className="mb-1.5 h-7 w-7" />
                  <span className="text-xs">Creative image preview</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900">{form.headline || 'Advertisement Headline'}</p>
                  <p className="truncate text-[11px] text-slate-500">{form.description || form.productCategory}</p>
                </div>
                {form.callToAction && (
                  <span className="shrink-0 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-semibold text-white">
                    {form.callToAction}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" /> {form.publishedAt}</span>
              {form.destinationUrl && (
                <a href={form.destinationUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline">
                  Landing URL <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
