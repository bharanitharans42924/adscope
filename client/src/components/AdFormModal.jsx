import { useEffect, useState } from 'react';
import { Upload, Sparkles, Loader2 } from 'lucide-react';
import Modal from './Modal';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { PLATFORMS, CREATIVE_FORMATS, MESSAGE_CATEGORIES } from '../utils/constants';

const EMPTY = {
  brandName: '',
  platform: 'Meta (Facebook)',
  headline: '',
  adCopy: '',
  cta: '',
  destinationUrl: '',
  sourceAdUrl: '',
  creativeFormat: 'Static Image',
  category: 'Uncategorized',
  publicationDate: new Date().toISOString().slice(0, 10),
  notes: '',
  imageUrl: '',
  autoAnalyze: true,
};

export default function AdFormModal({ open, onClose, initialAd = null, onSaved }) {
  const isEdit = Boolean(initialAd?._id);
  const { showToast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialAd) {
      setForm({
        brandName: initialAd.brandName || '',
        platform: initialAd.platform || 'Meta (Facebook)',
        headline: initialAd.headline || '',
        adCopy: initialAd.adCopy || '',
        cta: initialAd.cta || '',
        destinationUrl: initialAd.destinationUrl || '',
        sourceAdUrl: initialAd.sourceAdUrl || '',
        creativeFormat: initialAd.creativeFormat || 'Static Image',
        category: initialAd.category || 'Uncategorized',
        publicationDate: initialAd.publicationDate
          ? new Date(initialAd.publicationDate).toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10),
        notes: initialAd.notes || '',
        imageUrl: initialAd.imageUrl || '',
        autoAnalyze: false,
      });
      setPreviewUrl(initialAd.imageUrl || '');
    } else {
      setForm(EMPTY);
      setPreviewUrl('');
    }
    setImageFile(null);
  }, [open, initialAd]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.brandName.trim() || !form.headline.trim()) {
      showToast('Brand name and headline are required.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'imageUrl' && imageFile) return;
        fd.append(k, String(v ?? ''));
      });
      if (imageFile) {
        fd.append('image', imageFile);
      }

      if (isEdit) {
        const { data } = await api.put(`/ads/${initialAd._id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showToast('Advertisement updated.');
        onSaved?.(data.ad);
      } else {
        const { data } = await api.post('/ads', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showToast(data.analyzed ? 'Advertisement saved and NLP-analyzed.' : 'Advertisement saved.');
        onSaved?.(data.ad);
      }
      onClose?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Advertisement' : 'Add Advertisement'}
      subtitle="Record competitor ad metadata and optionally upload creative imagery."
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Brand Name *</label>
            <input name="brandName" value={form.brandName} onChange={handleChange} className="input" placeholder="e.g. NovaCloud" required />
          </div>
          <div>
            <label className="label">Platform *</label>
            <select name="platform" value={form.platform} onChange={handleChange} className="input">
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label">Headline *</label>
          <input name="headline" value={form.headline} onChange={handleChange} className="input" placeholder="Main advertising headline" required />
        </div>

        <div>
          <label className="label">Main Advertising Copy</label>
          <textarea name="adCopy" value={form.adCopy} onChange={handleChange} rows={3} className="input resize-none" placeholder="Full body text of the advertisement..." />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Call to Action (CTA)</label>
            <input name="cta" value={form.cta} onChange={handleChange} className="input" placeholder="e.g. Start Free Trial" />
          </div>
          <div>
            <label className="label">Creative Format</label>
            <select name="creativeFormat" value={form.creativeFormat} onChange={handleChange} className="input">
              {CREATIVE_FORMATS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Publication Date</label>
            <input type="date" name="publicationDate" value={form.publicationDate} onChange={handleChange} className="input" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Destination URL</label>
            <input type="url" name="destinationUrl" value={form.destinationUrl} onChange={handleChange} className="input" placeholder="https://brand.com/landing-page" />
          </div>
          <div>
            <label className="label">Message Category</label>
            <select name="category" value={form.category} onChange={handleChange} className="input">
              {MESSAGE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label">Source Advertisement URL (Optional)</label>
          <input type="url" name="sourceAdUrl" value={form.sourceAdUrl} onChange={handleChange} className="input" placeholder="Link to official ad library entry or public reference" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Upload Creative Image</label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-600 transition hover:border-blue-400 hover:bg-blue-50/40">
              <Upload className="h-4 w-4" />
              <span>{imageFile ? imageFile.name : 'Choose PNG, JPG, WEBP'}</span>
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={handleFile} className="hidden" />
            </label>
          </div>
          <div>
            <label className="label">Or Image URL</label>
            <input name="imageUrl" value={form.imageUrl} onChange={(e) => { handleChange(e); setPreviewUrl(e.target.value); }} className="input" placeholder="https://.../creative.png" />
          </div>
        </div>

        {previewUrl && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
            <img src={previewUrl} alt="Creative preview" className="max-h-40 w-full rounded-lg object-contain" />
          </div>
        )}

        <div>
          <label className="label">Researcher Notes</label>
          <textarea name="notes" value={form.notes} onChange={handleChange} rows={2} className="input resize-none" placeholder="Context, campaign observations, placement details..." />
        </div>

        {!isEdit && (
          <label className="flex items-center gap-2.5 rounded-xl bg-violet-50/70 px-3.5 py-2.5 text-sm text-violet-900">
            <input type="checkbox" name="autoAnalyze" checked={form.autoAnalyze} onChange={handleChange} className="h-4 w-4 rounded border-violet-300 text-violet-600 focus:ring-violet-500" />
            <Sparkles className="h-4 w-4 text-violet-600" />
            <span>Run Python NLP analysis automatically upon saving</span>
          </label>
        )}

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? 'Save Changes' : 'Save Advertisement'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
