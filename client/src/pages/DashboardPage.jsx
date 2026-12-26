import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  Megaphone,
  Users2,
  Globe2,
  CheckCircle2,
  Sparkles,
  Plus,
  Database,
  ArrowUpRight,
  Loader2,
  FolderKanban,
  Trash2,
  TrendingUp,
  Image as ImageIcon,
  Lightbulb,
  BarChart3,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import Badge, { DataOriginBadge } from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import { CHART_COLORS, formatDate } from '../utils/constants';

function formatMonthLabel(ym) {
  if (!ym || !ym.includes('-')) return ym;
  const [y, m] = ym.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(d.getTime())) return ym;
  return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [projectModal, setProjectModal] = useState(false);
  const [newProject, setNewProject] = useState({ name: '', industry: '', description: '', status: 'active' });
  const [savingProject, setSavingProject] = useState(false);

  const navigate = useNavigate();
  const { showToast } = useToast();

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [overviewRes, projRes] = await Promise.all([
        api.get('/dashboard/overview'),
        api.get('/projects'),
      ]);
      setData(overviewRes.data);
      setProjects(projRes.data.projects || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleLoadSample = async () => {
    setSeeding(true);
    try {
      const res = await api.post('/sample-dataset/load');
      showToast(res.data.message);
      await fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    setSavingProject(true);
    try {
      await api.post('/projects', newProject);
      showToast('Research project created.');
      setNewProject({ name: '', industry: '', description: '', status: 'active' });
      await fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async (id) => {
    try {
      await api.delete(`/projects/${id}`);
      showToast('Project deleted.');
      await fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleProjectStatus = async (proj) => {
    const nextStatus = proj.status === 'active' ? 'completed' : 'active';
    try {
      await api.put(`/projects/${proj._id}`, { status: nextStatus });
      await fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading && !data) return <LoadingSpinner label="Loading advertising intelligence dashboard..." />;

  const kpis = data?.kpis || {};
  const timeline = data?.collectedOverTime || [];
  const platforms = data?.platforms || [];
  const categories = data?.categories || [];
  const competitorActivity = data?.competitorActivity || [];
  const recentAds = data?.recentAds || [];
  const latestInsights = data?.latestInsights || [];
  const engineOnline = data?.systemStatus?.analysisEngine?.online;
  const maxCompAds = Math.max(...competitorActivity.map((c) => c.adCount), 1);

  const analysisRate = kpis.totalAds
    ? Math.round(((kpis.analysisCompleted ?? kpis.analyzedAds ?? 0) / kpis.totalAds) * 100)
    : 0;

  // Chart 1: Collected Over Time
  const timelineChart = {
    labels: timeline.map((t) => formatMonthLabel(t.period)),
    datasets: [
      {
        label: 'Total Ads',
        data: timeline.map((t) => t.count),
        borderColor: '#2563EB',
        backgroundColor: 'rgba(37, 99, 235, 0.10)',
        fill: true,
        tension: 0.38,
        borderWidth: 2.5,
        pointRadius: 4,
        pointBackgroundColor: '#2563EB',
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2,
      },
      {
        label: 'Analyzed',
        data: timeline.map((t) => t.analyzed),
        borderColor: '#7C3AED',
        backgroundColor: 'rgba(124, 58, 237, 0.06)',
        fill: true,
        tension: 0.38,
        borderWidth: 2,
        pointRadius: 3.5,
        pointBackgroundColor: '#7C3AED',
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2,
      },
    ],
  };

  // Chart 2: By Platform
  const platformChart = {
    labels: platforms.map((p) => p.label),
    datasets: [
      {
        data: platforms.map((p) => p.count),
        backgroundColor: CHART_COLORS,
        borderWidth: 2,
        borderColor: '#FFFFFF',
        hoverOffset: 8,
      },
    ],
  };

  // Chart 3: Categories
  const categoryChart = {
    labels: categories.map((c) => (c.label.length > 20 ? `${c.label.slice(0, 20)}…` : c.label)),
    datasets: [
      {
        label: 'Advertisements',
        data: categories.map((c) => c.count),
        backgroundColor: categories.map((_c, i) => (i % 2 === 0 ? '#2563EB' : '#7C3AED')),
        borderRadius: 8,
        maxBarThickness: 34,
      },
    ],
  };

  // Chart 4: Competitor Activity Comparison
  const compChart = {
    labels: competitorActivity.slice(0, 6).map((c) => c.brandName),
    datasets: [
      {
        label: 'Total Ads',
        data: competitorActivity.slice(0, 6).map((c) => c.adCount),
        backgroundColor: competitorActivity.slice(0, 6).map((c) => c.color || '#2563EB'),
        borderRadius: 7,
        maxBarThickness: 28,
      },
      {
        label: 'Analyzed Ads',
        data: competitorActivity.slice(0, 6).map((c) => c.analyzedCount),
        backgroundColor: '#CBD5E1',
        borderRadius: 7,
        maxBarThickness: 28,
      },
    ],
  };

  const kpiCards = [
    {
      title: 'Total Advertisements',
      value: kpis.totalAds ?? 0,
      meta: `${kpis.activeProjects ?? 0} active project(s)`,
      icon: Megaphone,
      iconBg: 'bg-blue-50 text-blue-600 ring-blue-100',
      barColor: 'bg-blue-600',
    },
    {
      title: 'Competitor Brands',
      value: kpis.totalCompetitors ?? 0,
      meta: `${kpis.profiledCompetitors ?? 0} profiled brand(s)`,
      icon: Users2,
      iconBg: 'bg-violet-50 text-violet-600 ring-violet-100',
      barColor: 'bg-violet-600',
    },
    {
      title: 'Platforms Analysed',
      value: kpis.platformsAnalysed ?? 0,
      meta: platforms[0] ? `Top: ${platforms[0].label}` : 'No platforms yet',
      icon: Globe2,
      iconBg: 'bg-sky-50 text-sky-600 ring-sky-100',
      barColor: 'bg-sky-500',
    },
    {
      title: 'Analysis Completed',
      value: kpis.analysisCompleted ?? kpis.analyzedAds ?? 0,
      meta: `${analysisRate}% NLP coverage`,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
      barColor: 'bg-emerald-500',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Hero Section */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gradient-to-br from-blue-500/10 to-violet-500/15 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                  engineOnline
                    ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                    : 'bg-amber-50 text-amber-700 ring-amber-600/20'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${engineOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                Python NLP {engineOnline ? 'Online' : 'Offline'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                <Database className="h-3 w-3" />
                {data?.systemStatus?.database || 'mongodb'}
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl lg:text-[26px]">
              Welcome back! Here&rsquo;s your advertising intelligence overview.
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Track competitor messaging, analyze creative formats, and turn collected ads into actionable research insights.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button onClick={() => setProjectModal(true)} className="btn-secondary">
              <FolderKanban className="h-4 w-4" />
              Projects ({kpis.activeProjects ?? 0})
            </button>
            <button onClick={() => navigate('/collection')} className="btn-primary">
              <Plus className="h-4 w-4" />
              Collect Advertisements
            </button>
          </div>
        </div>
      </div>

      {/* Empty-State Quick Start Banner */}
      {kpis.totalAds === 0 && (
        <div className="card flex flex-col items-start justify-between gap-4 border-blue-200 bg-gradient-to-r from-blue-50 via-white to-violet-50 p-6 sm:flex-row sm:items-center">
          <div>
            <Badge variant="violet" className="mb-2">Getting Started</Badge>
            <h3 className="text-lg font-bold text-slate-900">Your advertising database is empty</h3>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Collect advertisements manually, validate and import a CSV file, or pull permitted public metadata.
              For a quick demo, load a clearly labeled sample dataset of 16 advertisements across 4 competitor brands.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <button onClick={handleLoadSample} disabled={seeding} className="btn-primary">
              {seeding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Load Sample Dataset
            </button>
            <button onClick={() => navigate('/collection')} className="btn-secondary">
              Collect Ads
            </button>
          </div>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map(({ title, value, meta, icon: Icon, iconBg, barColor }) => (
          <div
            key={title}
            className="card group relative overflow-hidden p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-soft"
          >
            <div className={`absolute inset-x-0 top-0 h-0.5 opacity-80 ${barColor}`} />
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
                <p className="mt-2.5 text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
                <p className="mt-1.5 text-xs font-medium text-slate-500">{meta}</p>
              </div>
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${iconBg}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts 2x2 Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Advertisements Collected Over Time */}
        <div className="card p-6 xl:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Advertisements Collected Over Time</h2>
              <p className="text-xs text-slate-500">Monthly volume of collected vs. NLP-analyzed advertisements</p>
            </div>
            <DataOriginBadge type="measured" />
          </div>
          {timeline.length > 0 ? (
            <div className="h-72">
              <Line
                data={timelineChart}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  interaction: { mode: 'index', intersect: false },
                  plugins: {
                    legend: { position: 'top', align: 'end', labels: { usePointStyle: true, boxWidth: 8 } },
                  },
                  scales: {
                    y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#F1F5F9' } },
                    x: { grid: { display: false } },
                  },
                }}
              />
            </div>
          ) : (
            <EmptyState icon={TrendingUp} title="No timeline data yet" description="Collected advertisements plotted over time will appear here." />
          )}
        </div>

        {/* Advertisements by Platform */}
        <div className="card p-6 xl:col-span-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Advertisements by Platform</h2>
              <p className="text-xs text-slate-500">Distribution across channels</p>
            </div>
            <DataOriginBadge type="measured" />
          </div>
          {platforms.length > 0 ? (
            <div className="flex h-72 flex-col items-center justify-center">
              <div className="relative h-48 w-48">
                <Doughnut
                  data={platformChart}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '66%',
                    plugins: { legend: { display: false } },
                  }}
                />
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-extrabold text-slate-900">{kpis.totalAds}</span>
                  <span className="text-[11px] font-medium text-slate-500">Total Ads</span>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1.5">
                {platforms.slice(0, 6).map((p, idx) => (
                  <div key={p.label} className="flex items-center gap-1.5 text-xs text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                    <span>{p.label}</span>
                    <span className="font-bold text-slate-900">{p.count}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState icon={Globe2} title="No platform breakdown" description="Add ads to inspect channel share." />
          )}
        </div>

        {/* Advertisement Categories */}
        <div className="card p-6 xl:col-span-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Advertisement Categories</h2>
              <p className="text-xs text-slate-500">Top message &amp; product categories across stored ads</p>
            </div>
            <DataOriginBadge type="measured" />
          </div>
          {categories.length > 0 ? (
            <div className="h-64">
              <Bar
                data={categoryChart}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: {
                    y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#F1F5F9' } },
                    x: { grid: { display: false } },
                  },
                }}
              />
            </div>
          ) : (
            <EmptyState icon={BarChart3} title="No categories yet" description="Categories populate once ads are collected or analyzed." />
          )}
        </div>

        {/* Competitor Activity Comparison */}
        <div className="card p-6 xl:col-span-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Competitor Activity Comparison</h2>
              <p className="text-xs text-slate-500">Total collected vs. analyzed ads per tracked brand</p>
            </div>
            <button onClick={() => navigate('/competitors')} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700">
              Compare <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {competitorActivity.length > 0 ? (
            <div className="h-64">
              <Bar
                data={compChart}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { position: 'top', align: 'end', labels: { usePointStyle: true, boxWidth: 8 } },
                  },
                  scales: {
                    y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#F1F5F9' } },
                    x: { grid: { display: false } },
                  },
                }}
              />
            </div>
          ) : (
            <EmptyState icon={Users2} title="No competitor activity yet" description="Create competitor profiles or collect ads to compare brands." />
          )}
        </div>
      </div>

      {/* Recent Advertisements Table */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Advertisements</h2>
            <p className="text-xs text-slate-500">Latest competitor creatives added to your AdScope library</p>
          </div>
          <button
            onClick={() => navigate('/library')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            View All in Library <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentAds.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Creative</th>
                  <th className="px-4 py-3">Brand Name</th>
                  <th className="px-4 py-3">Platform</th>
                  <th className="px-4 py-3">Headline</th>
                  <th className="px-4 py-3">Creative Type</th>
                  <th className="px-6 py-3 text-right">Date Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentAds.map((ad) => {
                  const brand = ad.brand || ad.brandName || 'Unknown';
                  const creativeType = ad.creativeType || ad.creativeFormat || 'Static Image';
                  const collected = ad.collectedAt || ad.createdAt;
                  return (
                    <tr
                      key={ad._id}
                      onClick={() => navigate(`/ads/${ad._id}`)}
                      className="cursor-pointer transition hover:bg-blue-50/40"
                    >
                      <td className="px-6 py-3">
                        {ad.imageUrl ? (
                          <img
                            src={ad.imageUrl}
                            alt={ad.headline}
                            className="h-11 w-16 rounded-lg border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-16 items-center justify-center rounded-lg border border-slate-200/80 bg-gradient-to-br from-slate-100 to-blue-50 text-slate-400">
                            <ImageIcon className="h-4 w-4" />
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-bold text-slate-900">{brand}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge variant="slate">{ad.platform}</Badge>
                      </td>
                      <td className="max-w-sm px-4 py-3">
                        <p className="truncate font-medium text-slate-800">{ad.headline}</p>
                        {ad.analysis?.messageCategory && (
                          <p className="truncate text-[11px] font-medium text-violet-600">
                            {ad.analysis.messageCategory}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge variant={ad.isAnalyzed ? 'violet' : 'blue'}>{creativeType}</Badge>
                      </td>
                      <td className="whitespace-nowrap px-6 py-3 text-right text-xs font-medium text-slate-500">
                        {formatDate(collected)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-6">
            <EmptyState
              icon={Megaphone}
              title="No advertisements collected yet"
              description="Use Collect Advertisements to add creatives manually, via CSV, URL, or authorized API."
              action={<button onClick={() => navigate('/collection')} className="btn-primary py-2 text-xs"><Plus className="h-3.5 w-3.5" /> Collect First Ad</button>}
            />
          </div>
        )}
      </div>

      {/* Bottom Intelligence Row: Latest Insights + Competitor Overview */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Latest Insights */}
        <div className="card p-6 flex flex-col">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Lightbulb className="h-4 w-4 text-violet-600" />
                Latest Insights
              </h2>
              <p className="text-xs text-slate-500">Automatically generated from your collected advertisement data</p>
            </div>
            <div className="flex items-center gap-2">
              <DataOriginBadge type="ai" />
              <button onClick={() => navigate('/insights')} className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700">
                All <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {latestInsights.length > 0 ? (
            <div className="space-y-3">
              {latestInsights.map((ins, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-violet-100 bg-gradient-to-r from-violet-50/70 via-white to-blue-50/40 p-4 transition hover:border-violet-200"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-violet-700">
                      {ins.type}
                    </span>
                    <Badge variant="violet">{ins.confidence}</Badge>
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900">{ins.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{ins.summary}</p>
                  {ins.evidence && (
                    <p className="mt-2 text-[11px] font-medium text-slate-400">Evidence: {ins.evidence}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1">
              <EmptyState
                icon={Sparkles}
                title={
                  data?.insightsSource === 'offline'
                    ? 'Python NLP engine is offline'
                    : 'No automated insights yet'
                }
                description={
                  data?.insightsSource === 'offline'
                    ? 'Start analysis-service/app.py to generate automatic strategic insights from your stored ads.'
                    : 'Collect advertisements to automatically generate messaging, format, and positioning insights.'
                }
              />
            </div>
          )}
        </div>

        {/* Competitor Overview */}
        <div className="card p-6 flex flex-col">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Users2 className="h-4 w-4 text-blue-600" />
                Competitor Overview
              </h2>
              <p className="text-xs text-slate-500">Tracked competitor brands with ad counts &amp; activity share</p>
            </div>
            <button onClick={() => navigate('/competitors')} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700">
              Manage <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {competitorActivity.length > 0 ? (
            <div className="space-y-3.5">
              {competitorActivity.slice(0, 6).map((comp) => (
                <div
                  key={comp.brandName}
                  onClick={() => navigate(`/library?search=${encodeURIComponent(comp.brandName)}`)}
                  className="cursor-pointer rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 transition hover:border-blue-200 hover:bg-blue-50/30"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white shadow-sm"
                        style={{ backgroundColor: comp.color || '#2563EB' }}
                      >
                        {comp.brandName.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">{comp.brandName}</p>
                        <p className="truncate text-[11px] text-slate-500">
                          {comp.industry} {comp.platforms.length ? `· ${comp.platforms.slice(0, 2).join(', ')}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-extrabold text-slate-900">{comp.adCount} <span className="text-xs font-medium text-slate-500">ads</span></p>
                      <p className="text-[11px] text-slate-400">{comp.share}% share</p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200/80">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.max((comp.adCount / maxCompAds) * 100, comp.adCount ? 8 : 0)}%`,
                          backgroundColor: comp.color || '#2563EB',
                        }}
                      />
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-slate-500">
                      {comp.analyzedCount}/{comp.adCount} analyzed
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1">
              <EmptyState
                icon={Users2}
                title="No competitors tracked yet"
                description="Add competitor brand profiles or collect advertisements to populate this overview."
                action={<button onClick={() => navigate('/competitors')} className="btn-secondary py-2 text-xs">Go to Competitor Analysis</button>}
              />
            </div>
          )}
        </div>
      </div>

      {/* Research Projects Modal */}
      <Modal
        open={projectModal}
        onClose={() => setProjectModal(false)}
        title="Research Projects"
        subtitle="Organize your advertising research studies and track active projects."
      >
        <form onSubmit={handleCreateProject} className="mb-6 space-y-3 rounded-xl bg-slate-50 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">New Project</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              value={newProject.name}
              onChange={(e) => setNewProject((p) => ({ ...p, name: e.target.value }))}
              className="input"
              placeholder="Project name *"
              required
            />
            <input
              value={newProject.industry}
              onChange={(e) => setNewProject((p) => ({ ...p, industry: e.target.value }))}
              className="input"
              placeholder="Industry (e.g. SaaS, Retail)"
            />
          </div>
          <input
            value={newProject.description}
            onChange={(e) => setNewProject((p) => ({ ...p, description: e.target.value }))}
            className="input"
            placeholder="Short research objective"
          />
          <div className="flex justify-end">
            <button type="submit" disabled={savingProject} className="btn-primary py-2 text-xs">
              {savingProject ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Create Project
            </button>
          </div>
        </form>

        <div className="space-y-2.5">
          {projects.length === 0 ? (
            <p className="py-4 text-center text-sm text-slate-500">No research projects created yet.</p>
          ) : (
            projects.map((p) => (
              <div key={p._id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">{p.name}</span>
                    <Badge variant={p.status === 'active' ? 'emerald' : 'slate'}>{p.status}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">{p.industry} {p.description ? `· ${p.description}` : ''}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    onClick={() => handleToggleProjectStatus(p)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Mark {p.status === 'active' ? 'Done' : 'Active'}
                  </button>
                  <button
                    onClick={() => handleDeleteProject(p._id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete project"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
