import { useEffect, useState, useCallback } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { Lightbulb, Sparkles, Database, AlertTriangle, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import Badge, { DataOriginBadge } from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { CHART_COLORS } from '../utils/constants';

export default function InsightsPage() {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadInsights = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/insights');
      setInsights(data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  if (loading) return <LoadingSpinner label="Aggregating research insights..." />;

  const measured = insights?.measuredData || {};
  const interpretations = insights?.aiInterpretations || [];
  const totalAds = measured.totalAds || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Insights &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Clear separation between exact measured dataset statistics and automated AI/NLP interpretations.
          </p>
        </div>
        <button onClick={loadInsights} className="btn-secondary">
          <RefreshCw className="h-4 w-4" /> Refresh Insights
        </button>
      </div>

      {/* Transparency Banner */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5"><DataOriginBadge type="measured" /> Exact database counts &amp; frequencies</span>
          <span className="inline-flex items-center gap-1.5"><DataOriginBadge type="ai" /> Automated NLP / heuristic commentary</span>
        </div>
        {insights?.engineStatus === 'offline' && (
          <Badge variant="amber">
            <AlertTriangle className="h-3 w-3" /> Python NLP Offline (Measured data shown)
          </Badge>
        )}
      </div>

      {totalAds === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title="No data to generate insights"
          description="Collect and analyze advertisements to unlock messaging, CTA, format, offer, and positioning insights."
        />
      ) : (
        <>
          {/* SECTION 1: AI / NLP INTERPRETATIONS */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Sparkles className="h-5 w-5 text-violet-600" />
                Strategic Interpretations
              </h2>
              <DataOriginBadge type="ai" />
            </div>

            {interpretations.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {interpretations.map((item, idx) => (
                  <div key={idx} className="card border-violet-200/80 bg-gradient-to-br from-violet-50/50 via-white to-white p-5">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-violet-700">
                        {item.type}
                      </span>
                      <Badge variant="violet">Confidence: {item.confidence}</Badge>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.summary}</p>
                    {item.evidence && (
                      <p className="mt-3 border-t border-violet-100 pt-2 text-[11px] font-medium text-slate-500">
                        Grounded in: {item.evidence}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="card border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                {insights?.engineMessage || 'Start the Python NLP analysis service to generate automated strategic interpretations.'}
              </div>
            )}
          </section>

          {/* SECTION 2: MEASURED DATA CHARTS */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Database className="h-5 w-5 text-blue-600" />
                Measured Advertising Metrics
              </h2>
              <DataOriginBadge type="measured" />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="card p-6">
                <h3 className="mb-1 text-base font-bold text-slate-900">Most Common Advertising Messages</h3>
                <p className="mb-4 text-xs text-slate-500">Count of ads classified per message category</p>
                <div className="h-64">
                  <Bar
                    data={{
                      labels: (measured.messageCategories || []).map((m) => m.category.length > 20 ? `${m.category.slice(0, 20)}…` : m.category),
                      datasets: [{ label: 'Ads', data: (measured.messageCategories || []).map((m) => m.count), backgroundColor: '#2563EB', borderRadius: 6 }],
                    }}
                    options={{ indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } }}
                  />
                </div>
              </div>

              <div className="card p-6">
                <h3 className="mb-1 text-base font-bold text-slate-900">Popular Creative Formats</h3>
                <p className="mb-4 text-xs text-slate-500">Share of creative formats observed</p>
                <div className="h-64">
                  <Doughnut
                    data={{
                      labels: (measured.creativeFormats || []).map((f) => f.format),
                      datasets: [{ data: (measured.creativeFormats || []).map((f) => f.count), backgroundColor: CHART_COLORS, borderWidth: 0 }],
                    }}
                    options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right' } } }}
                  />
                </div>
              </div>

              <div className="card p-6">
                <h3 className="mb-1 text-base font-bold text-slate-900">Frequently Used CTAs</h3>
                <p className="mb-4 text-xs text-slate-500">Top observed call-to-action buttons/copy</p>
                <div className="h-64">
                  <Bar
                    data={{
                      labels: (measured.topCtas || []).slice(0, 8).map((c) => c.cta),
                      datasets: [{ label: 'Count', data: (measured.topCtas || []).slice(0, 8).map((c) => c.count), backgroundColor: '#7C3AED', borderRadius: 6 }],
                    }}
                    options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }}
                  />
                </div>
              </div>

              <div className="card p-6">
                <h3 className="mb-1 text-base font-bold text-slate-900">Common Promotional Offers</h3>
                <p className="mb-4 text-xs text-slate-500">Explicit promotional incentives detected in ad copy</p>
                {(measured.commonOffers || []).length > 0 ? (
                  <div className="h-64">
                    <Bar
                      data={{
                        labels: measured.commonOffers.map((o) => o.offer),
                        datasets: [{ label: 'Ads', data: measured.commonOffers.map((o) => o.count), backgroundColor: '#F59E0B', borderRadius: 6 }],
                      }}
                      options={{ indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } }}
                    />
                  </div>
                ) : (
                  <p className="py-12 text-center text-sm text-slate-500">No explicit promotional offers detected yet.</p>
                )}
              </div>

              {(measured.timeline || []).length > 0 && (
                <div className="card p-6 lg:col-span-2">
                  <h3 className="mb-1 text-base font-bold text-slate-900">Advertising Trend Over Time</h3>
                  <p className="mb-4 text-xs text-slate-500">Total ads vs. promotion-led ads by month</p>
                  <div className="h-64">
                    <Line
                      data={{
                        labels: measured.timeline.map((t) => t.month),
                        datasets: [
                          {
                            label: 'Total Ads',
                            data: measured.timeline.map((t) => t.total),
                            borderColor: '#2563EB',
                            backgroundColor: '#2563EB20',
                            fill: true,
                            tension: 0.35,
                          },
                          {
                            label: 'Promo-Led Ads',
                            data: measured.timeline.map((t) => t.promo),
                            borderColor: '#7C3AED',
                            backgroundColor: '#7C3AED18',
                            fill: true,
                            tension: 0.35,
                          },
                        ],
                      }}
                      options={{ responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Brand Positioning Matrix */}
            {(measured.brandProfiles || []).length > 0 && (
              <div className="card overflow-hidden">
                <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Brand Positioning Differences</h3>
                    <p className="text-xs text-slate-500">Measured comparison of dominant themes, formats, CTAs &amp; promotional share</p>
                  </div>
                  <DataOriginBadge type="measured" />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-3">Brand</th>
                        <th className="px-4 py-3">Ads</th>
                        <th className="px-4 py-3">Dominant Message</th>
                        <th className="px-4 py-3">Dominant Format</th>
                        <th className="px-4 py-3">Top CTA</th>
                        <th className="px-4 py-3">Promo Share</th>
                        <th className="px-6 py-3 text-right">Headline Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {measured.brandProfiles.map((bp) => (
                        <tr key={bp.brandName} className="hover:bg-slate-50">
                          <td className="px-6 py-3.5 font-bold text-slate-900">{bp.brandName}</td>
                          <td className="px-4 py-3.5">{bp.adCount}</td>
                          <td className="px-4 py-3.5"><Badge variant="violet">{bp.dominantCategory}</Badge></td>
                          <td className="px-4 py-3.5 text-slate-600">{bp.dominantFormat}</td>
                          <td className="px-4 py-3.5 font-medium text-blue-700">{bp.dominantCta}</td>
                          <td className="px-4 py-3.5">{bp.promotionalShare}%</td>
                          <td className="px-6 py-3.5 text-right font-semibold text-emerald-700">{bp.avgHeadlineScore}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <p className="text-xs italic text-slate-500">{insights?.disclaimer}</p>
          </section>
        </>
      )}
    </div>
  );
}
