import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  Sparkles,
  Eye,
  Pencil,
  Trash2,
  ExternalLink,
  LayoutGrid,
  List,
  Loader2,
  Library as LibraryIcon,
  RotateCcw,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import Badge, { DataOriginBadge } from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import AdFormModal from '../components/AdFormModal';
import { formatDate } from '../utils/constants';

export default function LibraryPage() {
  const [ads, setAds] = useState([]);
  const [facets, setFacets] = useState({ brands: [], platforms: [], categories: [], formats: [] });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('table');
  const [filters, setFilters] = useState({
    search: '',
    brand: '',
    platform: '',
    category: '',
    dateFrom: '',
    dateTo: '',
    sort: 'newest',
    page: 1,
  });

  const [selectedAd, setSelectedAd] = useState(null);
  const [editingAd, setEditingAd] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [analyzingId, setAnalyzingId] = useState(null);

  const { showToast } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const itemsPerPage = user?.preferences?.itemsPerPage || 12;
  const compactTables = Boolean(user?.preferences?.compactTables);
  const cellPad = compactTables ? 'py-2' : 'py-3.5';

  // Sync URL ?search= parameter from top global search bar or dashboard links
  useEffect(() => {
    const q = searchParams.get('search') || '';
    setFilters((prev) => (prev.search === q ? prev : { ...prev, search: q, page: 1 }));
  }, [searchParams]);

  const fetchAds = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/ads', { params: { ...filters, limit: itemsPerPage } });
      setAds(data.ads || []);
      setFacets(data.facets || { brands: [], platforms: [], categories: [], formats: [] });
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, itemsPerPage, showToast]);

  useEffect(() => {
    const timer = setTimeout(fetchAds, 180);
    return () => clearTimeout(timer);
  }, [fetchAds]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const resetFilters = () => {
    setFilters({ search: '', brand: '', platform: '', category: '', dateFrom: '', dateTo: '', sort: 'newest', page: 1 });
  };

  const handleAnalyze = async (ad) => {
    setAnalyzingId(ad._id);
    try {
      const { data } = await api.post(`/analysis/${ad._id}`);
      showToast(`Analyzed: ${data.analysis.messageCategory}`);
      setSelectedAd(data.ad);
      await fetchAds();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleDelete = async (ad) => {
    if (!window.confirm(`Delete advertisement "${ad.headline}" from ${ad.brandName}?`)) return;
    try {
      await api.delete(`/ads/${ad._id}`);
      showToast('Advertisement deleted.');
      if (selectedAd?._id === ad._id) setSelectedAd(null);
      await fetchAds();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Advertisement Library
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Searchable database of {pagination.total} collected competitor advertisement(s).
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              onClick={() => setViewMode('table')}
              className={`rounded-lg p-1.5 ${viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'}`}
              title="Table view"
            >
              <List className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`rounded-lg p-1.5 ${viewMode === 'grid' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'}`}
              title="Card view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
          <button onClick={() => setAddOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add Ad
          </button>
        </div>
      </div>

      {/* Filters Card */}
      <div className="card p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="relative xl:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              className="input pl-10"
              placeholder="Search brand, headline, ad copy, CTA..."
            />
          </div>
          <select value={filters.brand} onChange={(e) => updateFilter('brand', e.target.value)} className="input">
            <option value="">All Brands</option>
            {facets.brands.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <select value={filters.platform} onChange={(e) => updateFilter('platform', e.target.value)} className="input">
            <option value="">All Platforms</option>
            {facets.platforms.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={filters.category} onChange={(e) => updateFilter('category', e.target.value)} className="input">
            <option value="">All Categories</option>
            {facets.categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>From</span>
            <input type="date" value={filters.dateFrom} onChange={(e) => updateFilter('dateFrom', e.target.value)} className="input py-1.5 text-xs" />
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>To</span>
            <input type="date" value={filters.dateTo} onChange={(e) => updateFilter('dateTo', e.target.value)} className="input py-1.5 text-xs" />
          </div>
          <select value={filters.sort} onChange={(e) => updateFilter('sort', e.target.value)} className="input w-auto py-1.5 text-xs">
            <option value="newest">Sort: Newest Published</option>
            <option value="oldest">Sort: Oldest Published</option>
            <option value="brand_asc">Sort: Brand (A–Z)</option>
            <option value="brand_desc">Sort: Brand (Z–A)</option>
            <option value="headline_asc">Sort: Headline (A–Z)</option>
            <option value="recently_added">Sort: Recently Added</option>
          </select>
          <button onClick={resetFilters} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800">
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <LoadingSpinner label="Loading advertisements..." />
      ) : ads.length === 0 ? (
        <EmptyState
          icon={LibraryIcon}
          title="No advertisements found"
          description="Try clearing your filters or add new advertisements from the Collection page."
          action={<button onClick={() => setAddOpen(true)} className="btn-primary"><Plus className="h-4 w-4" />Add First Advertisement</button>}
        />
      ) : viewMode === 'table' ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Brand</th>
                  <th className="px-4 py-3.5">Headline &amp; Copy</th>
                  <th className="px-4 py-3.5">Platform</th>
                  <th className="px-4 py-3.5">Format</th>
                  <th className="px-4 py-3.5">CTA</th>
                  <th className="px-4 py-3.5">Message Category</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ads.map((ad) => (
                  <tr key={ad._id} className="transition hover:bg-slate-50/80">
                    <td className={`whitespace-nowrap px-5 ${cellPad} font-semibold text-slate-900`}>
                      <div className="flex items-center gap-2.5">
                        {ad.imageUrl && (
                          <img src={ad.imageUrl} alt="" className="h-9 w-9 rounded-lg border border-slate-200 object-cover" />
                        )}
                        <span>{ad.brandName}</span>
                      </div>
                    </td>
                    <td className={`max-w-xs px-4 ${cellPad}`}>
                      <p className="truncate font-medium text-slate-900">{ad.headline}</p>
                      <p className="truncate text-xs text-slate-500">{ad.adCopy || 'No copy text'}</p>
                    </td>
                    <td className={`whitespace-nowrap px-4 ${cellPad}`}>
                      <Badge variant="slate">{ad.platform}</Badge>
                    </td>
                    <td className={`whitespace-nowrap px-4 ${cellPad} text-xs text-slate-600`}>{ad.creativeFormat}</td>
                    <td className={`whitespace-nowrap px-4 ${cellPad} text-xs font-medium text-blue-700`}>{ad.cta || '—'}</td>
                    <td className={`whitespace-nowrap px-4 ${cellPad}`}>
                      <Badge variant={ad.isAnalyzed ? 'violet' : 'amber'}>
                        {ad.analysis?.messageCategory || ad.category || 'Uncategorized'}
                      </Badge>
                    </td>
                    <td className={`whitespace-nowrap px-4 ${cellPad} text-xs text-slate-500`}>{formatDate(ad.publicationDate)}</td>
                    <td className={`whitespace-nowrap px-5 ${cellPad} text-right`}>
                      <div className="inline-flex items-center gap-1">
                        <button onClick={() => navigate(`/ads/${ad._id}`)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Open detail page">
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleAnalyze(ad)}
                          disabled={analyzingId === ad._id}
                          className="rounded-lg p-1.5 text-violet-600 hover:bg-violet-50"
                          title="Run NLP Analysis"
                        >
                          {analyzingId === ad._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                        </button>
                        <button onClick={() => setEditingAd(ad)} className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600" title="Edit">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleDelete(ad)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600" title="Delete">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ads.map((ad) => (
            <div key={ad._id} className="card flex flex-col overflow-hidden transition hover:shadow-soft">
              {ad.imageUrl && (
                <img src={ad.imageUrl} alt={ad.headline} className="h-40 w-full border-b border-slate-100 object-cover" />
              )}
              <div className="flex flex-1 flex-col p-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">{ad.brandName}</span>
                  <Badge variant="slate">{ad.platform}</Badge>
                </div>
                <h3 className="line-clamp-2 text-sm font-semibold text-slate-800">{ad.headline}</h3>
                <p className="mt-1.5 line-clamp-3 flex-1 text-xs leading-relaxed text-slate-500">
                  {ad.adCopy || 'No copy text provided.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <Badge variant={ad.isAnalyzed ? 'violet' : 'amber'}>
                    {ad.analysis?.messageCategory || ad.category}
                  </Badge>
                  {ad.cta && <Badge variant="blue">{ad.cta}</Badge>}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-[11px] text-slate-400">{formatDate(ad.publicationDate)}</span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => navigate(`/ads/${ad._id}`)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" title="Open detail page"><Eye className="h-4 w-4" /></button>
                    <button onClick={() => handleAnalyze(ad)} className="rounded-lg p-1.5 text-violet-600 hover:bg-violet-50"><Sparkles className="h-4 w-4" /></button>
                    <button onClick={() => setEditingAd(ad)} className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => handleDelete(ad)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-slate-600">
          <span>Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)</span>
          <div className="flex gap-2">
            <button
              disabled={pagination.page <= 1}
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
              className="btn-secondary py-1.5 text-xs"
            >
              Previous
            </button>
            <button
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
              className="btn-secondary py-1.5 text-xs"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        open={Boolean(selectedAd)}
        onClose={() => setSelectedAd(null)}
        title={selectedAd?.brandName || 'Advertisement Details'}
        subtitle={selectedAd ? `${selectedAd.platform} · Published ${formatDate(selectedAd.publicationDate)} · Source: ${selectedAd.sourceType}` : ''}
        size="xl"
      >
        {selectedAd && (
          <div className="space-y-5">
            {selectedAd.imageUrl && (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                <img src={selectedAd.imageUrl} alt={selectedAd.headline} className="max-h-72 w-full rounded-lg object-contain" />
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Headline</p>
                <p className="mt-1 text-base font-bold text-slate-900">{selectedAd.headline}</p>
                <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Main Ad Copy</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">{selectedAd.adCopy || 'No copy text stored.'}</p>
              </div>
              <div className="space-y-2.5 rounded-xl border border-slate-200 p-4 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">CTA:</span><span className="font-semibold text-blue-700">{selectedAd.cta || '—'}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Creative Format:</span><span className="font-medium text-slate-900">{selectedAd.creativeFormat}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Category:</span><span className="font-medium text-slate-900">{selectedAd.category}</span></div>
                {selectedAd.destinationUrl && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Destination:</span>
                    <a href={selectedAd.destinationUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 truncate text-blue-600 hover:underline">
                      Open Link <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
                {selectedAd.sourceAdUrl && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Source URL:</span>
                    <a href={selectedAd.sourceAdUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 truncate text-blue-600 hover:underline">
                      View Source <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
                {selectedAd.notes && (
                  <div className="border-t border-slate-100 pt-2">
                    <p className="text-xs font-semibold text-slate-500">Notes</p>
                    <p className="mt-0.5 text-xs text-slate-700">{selectedAd.notes}</p>
                  </div>
                )}
              </div>
            </div>

            {selectedAd.isAnalyzed && selectedAd.analysis?.messageCategory ? (
              <div className="rounded-2xl border border-violet-200 bg-violet-50/60 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-violet-600" />
                    <span className="text-sm font-bold text-slate-900">NLP Analysis Summary</span>
                  </div>
                  <DataOriginBadge type="ai" />
                </div>
                <p className="text-sm text-slate-700">{selectedAd.analysis.interpretation}</p>
                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div className="rounded-lg bg-white p-2.5 border border-violet-100">
                    <p className="text-slate-400">Category</p>
                    <p className="font-semibold text-slate-900">{selectedAd.analysis.messageCategory}</p>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 border border-violet-100">
                    <p className="text-slate-400">Confidence</p>
                    <p className="font-semibold text-violet-700">{Math.round((selectedAd.analysis.categoryConfidence || 0) * 100)}%</p>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 border border-violet-100">
                    <p className="text-slate-400">Sentiment</p>
                    <p className="font-semibold text-slate-900">{selectedAd.analysis.sentiment?.label || '—'}</p>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 border border-violet-100">
                    <p className="text-slate-400">Primary Offer</p>
                    <p className="font-semibold text-slate-900">{selectedAd.analysis.offerAnalysis?.primaryOffer || 'None'}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-4">
                <span className="text-sm text-amber-800">This advertisement has not been analyzed by the Python NLP engine yet.</span>
                <button onClick={() => handleAnalyze(selectedAd)} disabled={analyzingId === selectedAd._id} className="btn-primary py-2 text-xs">
                  {analyzingId === selectedAd._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  Analyze Now
                </button>
              </div>
            )}

            <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button onClick={() => { navigate(`/ads/${selectedAd._id}`); setSelectedAd(null); }} className="btn-secondary">
                <Eye className="h-4 w-4" /> Full Details
              </button>
              <button onClick={() => { setEditingAd(selectedAd); setSelectedAd(null); }} className="btn-secondary">
                <Pencil className="h-4 w-4" /> Edit
              </button>
              <button onClick={() => handleAnalyze(selectedAd)} disabled={analyzingId === selectedAd._id} className="btn-primary">
                {analyzingId === selectedAd._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Analyse Advertisement
              </button>
            </div>
          </div>
        )}
      </Modal>

      <AdFormModal open={addOpen} onClose={() => setAddOpen(false)} onSaved={fetchAds} />
      <AdFormModal open={Boolean(editingAd)} initialAd={editingAd} onClose={() => setEditingAd(null)} onSaved={fetchAds} />
    </div>
  );
}
