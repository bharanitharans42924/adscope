import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bar, Line, Pie } from 'react-chartjs-2';
import {
  Plus,
  Users2,
  Pencil,
  Trash2,
  GitCompare,
  Loader2,
  ExternalLink,
  Link2,
  Eye,
  Lightbulb,
  RotateCcw,
  Megaphone,
  Filter,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import Badge, { DataOriginBadge } from '../components/Badge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { PLATFORMS, CREATIVE_FORMATS, CHART_COLORS, formatDate } from '../utils/constants';

const EMPTY_COMP = {
  name: '',
  industry: '',
  website: '',
  description: '',
  positioningStatement: '',
  primaryPlatforms: [],
  brandColor: '#2563EB',
};

export default function CompetitorsPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [competitors, setCompetitors] = useState([]);
  const [unprofiled, setUnprofiled] = useState([]);
  const [comparableBrands, setComparableBrands] = useState([]);
  const [availablePlatforms, setAvailablePlatforms] = useState([]);
  const [loading, setLoading] = useState(true);

  // CRUD Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_COMP);
  const [saving, setSaving] = useState(false);

  // View Brand Ads Modal
  const [viewingBrand, setViewingBrand] = useState(null);
  const [brandAds, setBrandAds] = useState([]);
  const [loadingBrandAds, setLoadingBrandAds] = useState(false);

  // Associate Ads Modal
  const [assocComp, setAssocComp] = useState(null);
  const [allAds, setAllAds] = useState([]);
  const [checkedAdIds, setCheckedAdIds] = useState([]);

  // Comparison state (dropdown slots + filters)
  const [selectedBrands, setSelectedBrands] = useState(['', '']);
  const [filters, setFilters] = useState({
    platform: '',
    creativeType: '',
    dateFrom: '',
    dateTo: '',
  });
  const [comparison, setComparison] = useState(null);
  const [comparing, setComparing] = useState(false);

  const loadCompetitors = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/competitors');
      const comps = data.competitors || [];
      const brandList = data.comparableBrands || comps.map((c) => c.name);
      setCompetitors(comps);
      setUnprofiled(data.unprofiledBrands || []);
      setComparableBrands(brandList);
      setAvailablePlatforms(data.platforms || []);

      setSelectedBrands((prev) => {
        const cleaned = prev.filter((b) => b && brandList.includes(b));
        if (cleaned.length >= 2) return prev;
        if (brandList.length >= 2) return [brandList[0], brandList[1]];
        if (brandList.length === 1) return [brandList[0], ''];
        return ['', ''];
      });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadCompetitors();
  }, [loadCompetitors]);

  const activeBrands = Array.from(new Set(selectedBrands.map((b) => b.trim()).filter(Boolean)));

  const runComparison = useCallback(async () => {
    if (activeBrands.length < 2) {
      setComparison(null);
      return;
    }
    setComparing(true);
    try {
      const { data } = await api.get('/competitors/compare', {
        params: {
          brands: activeBrands.join(','),
          ...(filters.platform ? { platform: filters.platform } : {}),
          ...(filters.creativeType ? { creativeType: filters.creativeType } : {}),
          ...(filters.dateFrom ? { dateFrom: filters.dateFrom } : {}),
          ...(filters.dateTo ? { dateTo: filters.dateTo } : {}),
        },
      });
      setComparison(data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setComparing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBrands.join(','), filters.platform, filters.creativeType, filters.dateFrom, filters.dateTo, showToast]);

  useEffect(() => {
    runComparison();
  }, [runComparison]);

  const openCreate = (prefillName = '') => {
    setEditing(null);
    setForm({ ...EMPTY_COMP, name: prefillName });
    setModalOpen(true);
  };

  const openEdit = (comp) => {
    setEditing(comp);
    setForm({
      name: comp.name || '',
      industry: comp.industry || '',
      website: comp.website || '',
      description: comp.description || '',
      positioningStatement: comp.positioningStatement || '',
      primaryPlatforms: comp.primaryPlatforms || [],
      brandColor: comp.brandColor || '#2563EB',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/competitors/${editing._id}`, form);
        showToast('Competitor profile updated.');
      } else {
        const { data } = await api.post('/competitors', form);
        showToast(`Added ${data.competitor.name} (${data.linkedAds} ad(s) auto-linked).`);
      }
      setModalOpen(false);
      await loadCompetitors();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (comp) => {
    if (!window.confirm(`Delete competitor profile "${comp.name}"?`)) return;
    try {
      await api.delete(`/competitors/${comp._id}`);
      showToast('Competitor profile deleted.');
      setSelectedBrands((prev) => prev.map((b) => (b === comp.name ? '' : b)));
      await loadCompetitors();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleViewBrandAds = async (comp) => {
    setViewingBrand(comp);
    setLoadingBrandAds(true);
    setBrandAds([]);
    try {
      const { data } = await api.get(`/competitors/${comp._id}/ads`);
      setBrandAds(data.ads || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingBrandAds(false);
    }
  };

  const openAssociateModal = async (comp) => {
    setAssocComp(comp);
    try {
      const { data } = await api.get('/ads', { params: { limit: 100 } });
      setAllAds(data.ads || []);
      setCheckedAdIds((data.ads || []).filter((a) => a.competitor === comp._id).map((a) => a._id));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveAssociation = async () => {
    if (!assocComp || checkedAdIds.length === 0) {
      showToast('Select at least one advertisement to associate.', 'error');
      return;
    }
    try {
      const { data } = await api.post(`/competitors/${assocComp._id}/associate`, { adIds: checkedAdIds });
      showToast(data.message);
      setAssocComp(null);
      await loadCompetitors();
      await runComparison();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const togglePlatform = (plat) => {
    setForm((prev) => ({
      ...prev,
      primaryPlatforms: prev.primaryPlatforms.includes(plat)
        ? prev.primaryPlatforms.filter((p) => p !== plat)
        : [...prev.primaryPlatforms, plat],
    }));
  };

  const updateSlot = (idx, value) => {
    setSelectedBrands((prev) => prev.map((v, i) => (i === idx ? value : v)));
  };

  const addComparisonSlot = () => {
    if (selectedBrands.length >= 5) return;
    setSelectedBrands((prev) => [...prev, '']);
  };

  const removeComparisonSlot = (idx) => {
    if (selectedBrands.length <= 2) return;
    setSelectedBrands((prev) => prev.filter((_, i) => i !== idx));
  };

  const resetFilters = () => {
    setFilters({ platform: '', creativeType: '', dateFrom: '', dateTo: '' });
  };

  // Summary card calculations
  const comparedBrands = comparison?.brands || [];
  const topVolumeBrand = comparedBrands.length
    ? [...comparedBrands].sort((a, b) => b.totalAds - a.totalAds)[0]
    : null;
  const topPromoBrand = comparedBrands.length
    ? [...comparedBrands].sort((a, b) => b.promotionalShare - a.promotionalShare)[0]
    : null;

  const formatBreakdownList = (obj = {}) => {
    const entries = Object.entries(obj).sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) return 'None detected';
    return entries.map(([k, v]) => `${k} (${v})`).join(', ');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Competitor Analysis
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage competitor brand profiles, inspect their ads, and compare advertising strategies using real MongoDB data.
          </p>
        </div>
        <button onClick={() => openCreate()} className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Competitor Brand
        </button>
      </div>

      {/* Unprofiled brands discovered in ads */}
      {unprofiled.length > 0 && (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-blue-200 bg-blue-50/60 p-4">
          <div className="text-sm text-blue-900">
            <strong>Discovered in your ad database:</strong> Create profiles for unprofiled brands to track positioning and view their ads easily.
          </div>
          <div className="flex flex-wrap gap-2">
            {unprofiled.map((u) => (
              <button
                key={u.brandName}
                onClick={() => openCreate(u.brandName)}
                className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-blue-700 shadow-sm ring-1 ring-blue-200 hover:bg-blue-50"
              >
                <Plus className="h-3 w-3" /> {u.brandName} ({u.adCount} ads)
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Competitor Profiles Grid */}
      {loading ? (
        <LoadingSpinner label="Loading competitor profiles..." />
      ) : competitors.length === 0 ? (
        <EmptyState
          icon={Users2}
          title="No competitor profiles yet"
          description="Add competitor brands to associate advertisements and unlock side-by-side comparisons."
          action={<button onClick={() => openCreate()} className="btn-primary"><Plus className="h-4 w-4" />Create First Competitor</button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {competitors.map((comp) => (
            <div key={comp._id} className="card flex flex-col p-5 transition hover:shadow-soft">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white shadow-sm"
                    style={{ backgroundColor: comp.brandColor || '#2563EB' }}
                  >
                    {comp.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-slate-900">{comp.name}</h3>
                    <p className="truncate text-xs text-slate-500">{comp.industry || 'General'}</p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button onClick={() => openEdit(comp)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Edit brand">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => handleDelete(comp)} className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete brand">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <p className="mt-3 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-600">
                {comp.positioningStatement || comp.description || 'No positioning summary recorded.'}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge variant="blue">{comp.adCount} ads</Badge>
                <Badge variant="violet">{comp.analyzedCount} analyzed</Badge>
              </div>

              <div className="mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3">
                <button
                  onClick={() => handleViewBrandAds(comp)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <Eye className="h-3.5 w-3.5" /> View Ads
                </button>
                <button
                  onClick={() => openAssociateModal(comp)}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                  title="Associate advertisements"
                >
                  <Link2 className="h-3.5 w-3.5" />
                </button>
                {comp.website && (
                  <a href={comp.website} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50" title="Open website">
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Comparison Controls: Selection Dropdowns + Filters */}
      <div className="card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <GitCompare className="h-5 w-5 text-blue-600" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">Brand Strategy Comparison</h2>
              <p className="text-xs text-slate-500">Select two or more brands using the dropdowns below to calculate real-time comparisons.</p>
            </div>
          </div>
          <DataOriginBadge type="measured" />
        </div>

        {/* Brand Dropdowns */}
        <div className="flex flex-wrap items-end gap-3">
          {selectedBrands.map((brandVal, idx) => (
            <div key={idx} className="min-w-[190px] flex-1">
              <label className="label">Competitor Brand {String.fromCharCode(65 + idx)}</label>
              <div className="flex gap-1.5">
                <select
                  value={brandVal}
                  onChange={(e) => updateSlot(idx, e.target.value)}
                  className="input"
                >
                  <option value="">Select brand...</option>
                  {comparableBrands.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
                {selectedBrands.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeComparisonSlot(idx)}
                    className="rounded-xl border border-slate-200 px-2.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Remove brand slot"
                  >
                    &times;
                  </button>
                )}
              </div>
            </div>
          ))}
          {selectedBrands.length < 5 && comparableBrands.length > selectedBrands.length && (
            <button type="button" onClick={addComparisonSlot} className="btn-secondary shrink-0">
              <Plus className="h-4 w-4" /> Add Brand
            </button>
          )}
        </div>

        {/* Comparison Filters */}
        <div className="flex flex-wrap items-end gap-3 rounded-xl bg-slate-50/90 p-3.5 border border-slate-200/70">
          <span className="flex items-center gap-1.5 self-center text-xs font-bold uppercase tracking-wider text-slate-500 pr-1">
            <Filter className="h-3.5 w-3.5" /> Filters
          </span>
          <select
            value={filters.platform}
            onChange={(e) => setFilters((f) => ({ ...f, platform: e.target.value }))}
            className="input w-auto py-1.5 text-xs"
          >
            <option value="">All Platforms</option>
            {Array.from(new Set([...availablePlatforms, ...PLATFORMS])).map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select
            value={filters.creativeType}
            onChange={(e) => setFilters((f) => ({ ...f, creativeType: e.target.value }))}
            className="input w-auto py-1.5 text-xs"
          >
            <option value="">All Creative Types</option>
            {['Image', 'Video', 'Carousel', 'Text-based', ...CREATIVE_FORMATS].filter((v, i, a) => a.indexOf(v) === i).map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
            className="input w-auto py-1.5 text-xs"
            title="Start date"
          />
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
            className="input w-auto py-1.5 text-xs"
            title="End date"
          />
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-white hover:text-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Comparison Results */}
      {activeBrands.length < 2 ? (
        <div className="card p-10 text-center text-sm text-slate-500">
          Select at least <strong>2 distinct brands</strong> in the dropdowns above to compare their advertising strategies.
        </div>
      ) : comparing || !comparison ? (
        <LoadingSpinner label="Calculating brand comparison from MongoDB..." />
      ) : (
        <div className="space-y-6">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Brands Compared</p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">{comparedBrands.length}</p>
              <p className="mt-1 truncate text-xs text-slate-500">{comparedBrands.map((b) => b.brandName).join(' vs ')}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Matched Advertisements</p>
              <p className="mt-2 text-3xl font-extrabold text-blue-600">{comparison.totalMatchedAds ?? 0}</p>
              <p className="mt-1 text-xs text-slate-500">Filtered from stored MongoDB records</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Highest Ad Volume</p>
              <p className="mt-2 truncate text-2xl font-extrabold text-slate-900">{topVolumeBrand?.brandName || 'N/A'}</p>
              <p className="mt-1 text-xs text-slate-500">{topVolumeBrand?.totalAds ?? 0} collected advertisement(s)</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Most Offer-Led Brand</p>
              <p className="mt-2 truncate text-2xl font-extrabold text-violet-700">{topPromoBrand?.brandName || 'N/A'}</p>
              <p className="mt-1 text-xs text-slate-500">{topPromoBrand?.promotionalShare ?? 0}% ads with offers</p>
            </div>
          </div>

          {/* Evidence-Backed Comparative Insights */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Lightbulb className="h-5 w-5 text-violet-600" />
                Comparative Insights (Dataset-Backed)
              </h3>
              <Badge variant="violet">Calculated from real ads</Badge>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(comparison.comparativeInsights || []).map((ins, idx) => (
                <div key={idx} className="card border-violet-200/70 bg-gradient-to-br from-violet-50/50 via-white to-white p-5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-violet-700">{ins.type}</p>
                  <h4 className="mt-1 text-sm font-bold text-slate-900">{ins.title}</h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{ins.summary}</p>
                  {ins.evidence && (
                    <p className="mt-2.5 border-t border-violet-100 pt-2 text-[11px] font-medium text-slate-400">
                      Evidence: {ins.evidence}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Visual Comparison Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Bar Chart: Advertisement Counts */}
            <div className="card p-6">
              <h3 className="mb-1 text-base font-bold text-slate-900">Advertisement Counts by Brand</h3>
              <p className="mb-4 text-xs text-slate-500">Total collected vs. analyzed vs. offer-led advertisements</p>
              <div className="h-72">
                <Bar
                  data={{
                    labels: comparedBrands.map((b) => b.brandName),
                    datasets: [
                      {
                        label: 'Total Ads',
                        data: comparedBrands.map((b) => b.totalAds),
                        backgroundColor: '#2563EB',
                        borderRadius: 7,
                      },
                      {
                        label: 'Analyzed',
                        data: comparedBrands.map((b) => b.analyzedAds),
                        backgroundColor: '#7C3AED',
                        borderRadius: 7,
                      },
                      {
                        label: 'Offer-Led',
                        data: comparedBrands.map((b) => b.promoAdsCount),
                        backgroundColor: '#F59E0B',
                        borderRadius: 7,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                      y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#F1F5F9' } },
                      x: { grid: { display: false } },
                    },
                  }}
                />
              </div>
            </div>

            {/* Bar Chart: Marketing Message Categories */}
            <div className="card p-6">
              <h3 className="mb-1 text-base font-bold text-slate-900">Marketing Message Categories</h3>
              <p className="mb-4 text-xs text-slate-500">Count of ads per classified message category</p>
              {comparison.dimensions.categories.length > 0 ? (
                <div className="h-72">
                  <Bar
                    data={{
                      labels: comparison.dimensions.categories.map((c) => (c.length > 16 ? `${c.slice(0, 16)}…` : c)),
                      datasets: comparedBrands.map((b) => ({
                        label: b.brandName,
                        data: comparison.dimensions.categories.map((c) => b.messages[c] || 0),
                        backgroundColor: b.color,
                        borderRadius: 6,
                      })),
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: {
                        y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#F1F5F9' } },
                        x: { grid: { display: false } },
                      },
                    }}
                  />
                </div>
              ) : (
                <p className="py-12 text-center text-sm text-slate-400">No message categories found for current filters.</p>
              )}
            </div>

            {/* Line Chart: Advertising Activity Over Time */}
            <div className="card p-6 lg:col-span-2">
              <h3 className="mb-1 text-base font-bold text-slate-900">Advertising Activity Over Time</h3>
              <p className="mb-4 text-xs text-slate-500">Monthly published advertisement volume across selected brands</p>
              {comparison.dimensions.timeline.length > 0 ? (
                <div className="h-64">
                  <Line
                    data={{
                      labels: comparison.dimensions.timeline,
                      datasets: comparedBrands.map((b) => ({
                        label: b.brandName,
                        data: comparison.dimensions.timeline.map((m) => b.timeline[m] || 0),
                        borderColor: b.color,
                        backgroundColor: `${b.color}20`,
                        fill: true,
                        tension: 0.35,
                        pointRadius: 4,
                        borderWidth: 2.5,
                      })),
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: {
                        y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#F1F5F9' } },
                        x: { grid: { display: false } },
                      },
                    }}
                  />
                </div>
              ) : (
                <p className="py-12 text-center text-sm text-slate-400">No timeline records match these filters.</p>
              )}
            </div>
          </div>

          {/* Pie Charts: Creative Format Distribution */}
          <div className="card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">Creative Format Distribution (Pie Charts)</h3>
                <p className="text-xs text-slate-500">Per-brand creative format share based on supplied metadata</p>
              </div>
              <DataOriginBadge type="measured" />
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {comparedBrands.map((b) => {
                const entries = Object.entries(b.formats || {});
                return (
                  <div key={b.brandName} className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: b.color }} />
                        {b.brandName}
                      </span>
                      <Badge variant="slate">{b.totalAds} ads</Badge>
                    </div>
                    {entries.length > 0 ? (
                      <div className="h-52">
                        <Pie
                          data={{
                            labels: entries.map(([k]) => k),
                            datasets: [
                              {
                                data: entries.map(([, v]) => v),
                                backgroundColor: CHART_COLORS,
                                borderColor: '#FFFFFF',
                                borderWidth: 2,
                              },
                            ],
                          }}
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } },
                          }}
                        />
                      </div>
                    ) : (
                      <p className="py-14 text-center text-xs text-slate-400">No ads matching filters</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Detailed Comparison Table */}
          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Detailed Messaging Strategy Comparison Table</h3>
                <p className="text-xs text-slate-500">Full side-by-side comparison across volume, messages, CTAs, offers, formats, and product benefits</p>
              </div>
              <DataOriginBadge type="measured" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="w-52 px-6 py-3.5">Dimension</th>
                    {comparedBrands.map((b) => (
                      <th key={b.brandName} className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-2 text-slate-900">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: b.color }} />
                          {b.brandName}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-6 py-3.5 font-semibold text-slate-700">Total Collected Ads</td>
                    {comparedBrands.map((b) => <td key={b.brandName} className="px-5 py-3.5 font-extrabold text-slate-900">{b.totalAds}</td>)}
                  </tr>
                  <tr>
                    <td className="px-6 py-3.5 font-semibold text-slate-700">NLP Analyzed Ads</td>
                    {comparedBrands.map((b) => <td key={b.brandName} className="px-5 py-3.5 text-slate-700">{b.analyzedAds} / {b.totalAds}</td>)}
                  </tr>
                  <tr>
                    <td className="px-6 py-3.5 font-semibold text-slate-700">Dominant Message</td>
                    {comparedBrands.map((b) => <td key={b.brandName} className="px-5 py-3.5"><Badge variant="violet">{b.dominantMessage}</Badge></td>)}
                  </tr>
                  <tr>
                    <td className="px-6 py-3.5 font-semibold text-slate-700">Message Breakdown</td>
                    {comparedBrands.map((b) => <td key={b.brandName} className="px-5 py-3.5 text-xs text-slate-600">{formatBreakdownList(b.messages)}</td>)}
                  </tr>
                  <tr>
                    <td className="px-6 py-3.5 font-semibold text-slate-700">Common CTAs</td>
                    {comparedBrands.map((b) => <td key={b.brandName} className="px-5 py-3.5 text-xs font-medium text-blue-700">{formatBreakdownList(b.ctas)}</td>)}
                  </tr>
                  <tr>
                    <td className="px-6 py-3.5 font-semibold text-slate-700">Promotional Offers</td>
                    {comparedBrands.map((b) => (
                      <td key={b.brandName} className="px-5 py-3.5 text-xs text-slate-700">
                        <span className="font-bold text-amber-700">{b.promotionalShare}% offer-led</span>
                        <br />
                        <span className="text-slate-500">{formatBreakdownList(b.offers)}</span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-6 py-3.5 font-semibold text-slate-700">Creative Formats</td>
                    {comparedBrands.map((b) => <td key={b.brandName} className="px-5 py-3.5 text-xs text-slate-600">{formatBreakdownList(b.formats)}</td>)}
                  </tr>
                  <tr>
                    <td className="px-6 py-3.5 font-semibold text-slate-700">Product Benefits</td>
                    {comparedBrands.map((b) => <td key={b.brandName} className="px-5 py-3.5 text-xs text-emerald-800">{formatBreakdownList(b.benefits)}</td>)}
                  </tr>
                  <tr>
                    <td className="px-6 py-3.5 font-semibold text-slate-700">Avg. Headline Score</td>
                    {comparedBrands.map((b) => <td key={b.brandName} className="px-5 py-3.5 font-bold text-emerald-700">{b.avgHeadlineScore}/100</td>)}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Competitor Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add Competitor Brand'}
        subtitle="Existing advertisements with a matching brand name will be linked automatically."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Brand Name *</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" required />
            </div>
            <div>
              <label className="label">Industry</label>
              <input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className="input" placeholder="e.g. Cloud SaaS, Retail" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="label">Website</label>
              <input type="url" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="input" placeholder="https://brand.com" />
            </div>
            <div>
              <label className="label">Chart Color</label>
              <input type="color" value={form.brandColor} onChange={(e) => setForm({ ...form, brandColor: e.target.value })} className="input h-[42px] p-1" />
            </div>
          </div>
          <div>
            <label className="label">Positioning Statement</label>
            <input value={form.positioningStatement} onChange={(e) => setForm({ ...form, positioningStatement: e.target.value })} className="input" placeholder="How does this brand differentiate itself?" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input resize-none" />
          </div>
          <div>
            <label className="label">Primary Platforms</label>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.slice(0, 8).map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => togglePlatform(p)}
                  className={`rounded-full px-3 py-1 text-xs font-medium ring-1 transition ${
                    form.primaryPlatforms.includes(p)
                      ? 'bg-blue-600 text-white ring-blue-600'
                      : 'bg-slate-50 text-slate-600 ring-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? 'Update Brand' : 'Create Profile'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Brand Ads Modal */}
      <Modal
        open={Boolean(viewingBrand)}
        onClose={() => setViewingBrand(null)}
        title={`Advertisements for ${viewingBrand?.name || ''}`}
        subtitle={`${brandAds.length} advertisement(s) linked to this brand`}
        size="xl"
      >
        {loadingBrandAds ? (
          <LoadingSpinner label="Loading brand advertisements..." />
        ) : brandAds.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="No advertisements linked yet"
            description="Associate existing ads with this brand or collect new ads using this exact brand name."
          />
        ) : (
          <div className="max-h-[60vh] space-y-2.5 overflow-y-auto pr-1">
            {brandAds.map((ad) => (
              <div
                key={ad._id}
                onClick={() => { setViewingBrand(null); navigate(`/ads/${ad._id}`); }}
                className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5 transition hover:border-blue-300 hover:bg-blue-50/40"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-bold text-slate-900">{ad.headline}</p>
                    <Badge variant="slate">{ad.platform}</Badge>
                    <Badge variant={ad.isAnalyzed ? 'violet' : 'amber'}>
                      {ad.analysis?.messageCategory || ad.analysisStatus || 'pending'}
                    </Badge>
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500">{ad.adCopy || ad.description || 'No copy text'}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {ad.creativeType || ad.creativeFormat} &middot; CTA: {ad.callToAction || ad.cta || '—'} &middot; {formatDate(ad.publishedAt || ad.publicationDate)}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-blue-600">
                  <Sparkles className="h-3.5 w-3.5" /> Inspect
                </span>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Associate Ads Modal */}
      <Modal
        open={Boolean(assocComp)}
        onClose={() => setAssocComp(null)}
        title={`Associate Ads with ${assocComp?.name || ''}`}
        subtitle="Select advertisements to assign to this competitor profile."
      >
        <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
          {allAds.map((ad) => (
            <label key={ad._id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm hover:bg-slate-50">
              <input
                type="checkbox"
                checked={checkedAdIds.includes(ad._id)}
                onChange={() =>
                  setCheckedAdIds((prev) =>
                    prev.includes(ad._id) ? prev.filter((id) => id !== ad._id) : [...prev, ad._id]
                  )
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-900">{ad.brand || ad.brandName} — {ad.headline}</p>
                <p className="text-xs text-slate-500">{ad.platform} &middot; {ad.creativeType || ad.creativeFormat}</p>
              </div>
            </label>
          ))}
        </div>
        <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button onClick={() => setAssocComp(null)} className="btn-secondary">Cancel</button>
          <button onClick={handleSaveAssociation} className="btn-primary">Associate Selected ({checkedAdIds.length})</button>
        </div>
      </Modal>
    </div>
  );
}
