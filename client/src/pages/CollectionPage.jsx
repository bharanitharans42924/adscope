import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, FileSpreadsheet, Link2, Globe, ShieldCheck, ArrowUpRight } from 'lucide-react';
import api from '../services/api';
import Badge from '../components/Badge';
import ManualEntryTab from '../components/collection/ManualEntryTab';
import CsvImportTab from '../components/collection/CsvImportTab';
import UrlImportTab from '../components/collection/UrlImportTab';
import ApiIntegrationTab from '../components/collection/ApiIntegrationTab';

const TABS = [
  { id: 'manual', label: 'Manual Entry', desc: 'Single ad + image upload', icon: PlusCircle },
  { id: 'csv', label: 'CSV Import', desc: 'Validate, preview & progress', icon: FileSpreadsheet },
  { id: 'url', label: 'URL Import', desc: 'Permitted metadata reader', icon: Link2 },
  { id: 'api', label: 'API Integration', desc: 'Authorized data providers', icon: Globe },
];

export default function CollectionPage() {
  const [tab, setTab] = useState('manual');
  const [manualPrefill, setManualPrefill] = useState(null);
  const [stats, setStats] = useState({ total: 0, analyzed: 0 });
  const navigate = useNavigate();

  const loadStats = useCallback(async () => {
    try {
      const { data } = await api.get('/dashboard/overview');
      setStats({
        total: data.kpis?.totalAds ?? 0,
        analyzed: data.kpis?.analyzedAds ?? 0,
      });
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleFallbackToManual = (suggested) => {
    setManualPrefill(suggested);
    setTab('manual');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Advertisement Collection
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Collect competitor advertisements through compliant channels: manual curation, validated CSV imports, public URL metadata, and authorized APIs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="emerald" className="py-1 px-3">
            <ShieldCheck className="h-3.5 w-3.5" /> Permitted Sources Only
          </Badge>
          <button onClick={() => navigate('/library')} className="btn-secondary py-2 text-xs">
            View Library ({stats.total})
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Collection Method Tabs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {TABS.map(({ id, label, desc, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-transparent bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-soft'
                  : 'border-slate-200 bg-white text-slate-700 shadow-sm hover:border-blue-300 hover:bg-slate-50'
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  active ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-600'
                }`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className={`text-sm font-bold ${active ? 'text-white' : 'text-slate-900'}`}>{label}</p>
                <p className={`truncate text-xs ${active ? 'text-blue-100' : 'text-slate-500'}`}>{desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Method Panel */}
      {tab === 'manual' && (
        <ManualEntryTab
          prefill={manualPrefill}
          onClearPrefill={() => setManualPrefill(null)}
          onSaved={loadStats}
        />
      )}
      {tab === 'csv' && <CsvImportTab onImported={loadStats} />}
      {tab === 'url' && (
        <UrlImportTab
          onFallbackToManual={handleFallbackToManual}
          onSaved={loadStats}
        />
      )}
      {tab === 'api' && <ApiIntegrationTab onImported={loadStats} />}
    </div>
  );
}
