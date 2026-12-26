import { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Badge from '../Badge';

const CHUNK_SIZE = 10;

export default function CsvImportTab({ onImported }) {
  const { showToast } = useToast();

  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [validating, setValidating] = useState(false);
  const [validation, setValidation] = useState(null);
  const [rowFilter, setRowFilter] = useState('all'); // all | valid | invalid
  const [autoAnalyze, setAutoAnalyze] = useState(true);

  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [summary, setSummary] = useState(null);

  const handleDownloadTemplate = async () => {
    try {
      const res = await api.get('/ads/csv-template', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'adscope-import-template.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleValidateFile = async (selectedFile) => {
    if (!selectedFile) return;
    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      showToast('Please select a valid .csv file.', 'error');
      return;
    }
    setFile(selectedFile);
    setSummary(null);
    setProgress(0);
    setValidating(true);
    try {
      const fd = new FormData();
      fd.append('file', selectedFile);
      const { data } = await api.post('/ads/import/csv/validate', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setValidation(data);
      setRowFilter(data.invalidCount > 0 ? 'all' : 'valid');
      showToast(`Validated ${data.totalRows} row(s): ${data.validCount} valid, ${data.invalidCount} invalid.`, data.invalidCount > 0 ? 'info' : 'success');
    } catch (err) {
      setValidation(null);
      showToast(err.message, 'error');
    } finally {
      setValidating(false);
    }
  };

  const handleImportValid = async () => {
    if (!validation || validation.validCount === 0) {
      showToast('No valid rows available to import.', 'error');
      return;
    }

    setImporting(true);
    setProgress(5);
    setSummary(null);

    const rows = validation.validRows;
    const total = rows.length;
    let importedTotal = 0;
    let failedTotal = validation.invalidCount;
    let analyzedTotal = 0;
    const allFailures = validation.invalidRows.map((r) => ({
      rowNumber: r.rowNumber,
      brand: r.brand || '—',
      headline: r.headline || '—',
      reason: r.errors.join('; '),
    }));

    try {
      for (let i = 0; i < total; i += CHUNK_SIZE) {
        const chunk = rows.slice(i, i + CHUNK_SIZE);
        const isLast = i + CHUNK_SIZE >= total;
        const { data } = await api.post('/ads/import/csv', {
          rows: chunk,
          autoAnalyze,
          skipActivityLog: !isLast,
        });
        importedTotal += data.importedCount || 0;
        analyzedTotal += data.analyzedCount || 0;
        if (Array.isArray(data.failedRows) && data.failedRows.length > 0) {
          failedTotal += data.failedRows.length;
          allFailures.push(...data.failedRows);
        }
        const pct = Math.min(Math.round(((i + chunk.length) / total) * 100), 100);
        setProgress(pct);
      }

      setSummary({
        importedCount: importedTotal,
        failedCount: failedTotal,
        analyzedCount: analyzedTotal,
        failedRows: allFailures,
      });
      showToast(`Imported ${importedTotal} advertisement(s)${failedTotal ? ` (${failedTotal} failed)` : ''}.`);
      onImported?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setImporting(false);
    }
  };

  const reset = () => {
    setFile(null);
    setValidation(null);
    setSummary(null);
    setProgress(0);
    setRowFilter('all');
  };

  const displayedRows = (validation?.rows || []).filter((r) => {
    if (rowFilter === 'valid') return r.valid;
    if (rowFilter === 'invalid') return !r.valid;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="card p-6 space-y-5">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">CSV Bulk Import &amp; Validator</h2>
            <p className="text-sm text-slate-500">
              Upload a CSV file to preview rows, validate required fields (`brand`, `headline`, `platform`), and track live import progress.
            </p>
          </div>
          <div className="flex gap-2">
            {validation && (
              <button onClick={reset} className="btn-secondary">
                <RotateCcw className="h-4 w-4" /> Start Over
              </button>
            )}
            <button onClick={handleDownloadTemplate} className="btn-secondary">
              <Download className="h-4 w-4" /> CSV Template
            </button>
          </div>
        </div>

        {/* Upload Dropzone */}
        <label
          onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleValidateFile(e.dataTransfer.files?.[0]);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
            dragActive ? 'border-blue-500 bg-blue-50/70' : 'border-slate-300 bg-slate-50/70 hover:border-blue-500 hover:bg-blue-50/30'
          }`}
        >
          {validating ? (
            <>
              <Loader2 className="mb-3 h-10 w-10 animate-spin text-blue-600" />
              <p className="text-sm font-semibold text-slate-800">Validating CSV rows...</p>
            </>
          ) : (
            <>
              <FileSpreadsheet className="mb-3 h-10 w-10 text-blue-500" />
              <p className="text-sm font-semibold text-slate-800">
                {file ? file.name : 'Drop a .csv file here or click to browse'}
              </p>
              <p className="mt-1 max-w-xl text-xs text-slate-500">
                Required columns: <strong>brand</strong>, <strong>headline</strong>, <strong>platform</strong>. Optional: description, adCopy, creativeType, callToAction, productCategory, destinationUrl, publishedAt.
              </p>
            </>
          )}
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => handleValidateFile(e.target.files?.[0])}
          />
        </label>

        {/* Validation Summary & Preview Table */}
        {validation && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Rows</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">{validation.totalRows}</p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Valid &amp; Ready</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-800">{validation.validCount}</p>
              </div>
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-rose-700">Invalid Rows</p>
                <p className="mt-1 text-2xl font-extrabold text-rose-800">{validation.invalidCount}</p>
              </div>
            </div>

            {/* Filter tabs + Import button */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-1.5 rounded-xl bg-slate-100 p-1">
                {[
                  { id: 'all', label: `All (${validation.totalRows})` },
                  { id: 'valid', label: `Valid (${validation.validCount})` },
                  { id: 'invalid', label: `Invalid (${validation.invalidCount})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRowFilter(f.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      rowFilter === f.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={autoAnalyze}
                    onChange={(e) => setAutoAnalyze(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-violet-600"
                  />
                  <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                  Auto-analyze with NLP
                </label>
                <button
                  onClick={handleImportValid}
                  disabled={importing || validation.validCount === 0}
                  className="btn-primary py-2 text-xs"
                >
                  {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  Import {validation.validCount} Valid Row(s)
                </button>
              </div>
            </div>

            {/* Live Progress Bar */}
            {(importing || progress > 0) && (
              <div className="space-y-1.5 rounded-xl border border-blue-200 bg-blue-50/70 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-blue-900">
                  <span>{importing ? 'Importing validated advertisements to MongoDB...' : 'Import Complete'}</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-blue-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-600 transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Preview Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <div className="max-h-96 overflow-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5">Row</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Brand</th>
                      <th className="px-3 py-2.5">Headline</th>
                      <th className="px-3 py-2.5">Platform</th>
                      <th className="px-3 py-2.5">Creative</th>
                      <th className="px-3 py-2.5">CTA</th>
                      <th className="px-3 py-2.5">Validation Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {displayedRows.map((row) => (
                      <tr key={row.rowNumber} className={row.valid ? '' : 'bg-rose-50/50'}>
                        <td className="px-3 py-2.5 font-mono text-slate-500">#{row.rowNumber}</td>
                        <td className="px-3 py-2.5">
                          <Badge variant={row.valid ? 'emerald' : 'rose'}>
                            {row.valid ? 'Valid' : 'Invalid'}
                          </Badge>
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-slate-900">{row.brand || <span className="text-rose-500">Missing</span>}</td>
                        <td className="max-w-[200px] truncate px-3 py-2.5 text-slate-700">{row.headline || <span className="text-rose-500">Missing</span>}</td>
                        <td className="px-3 py-2.5 text-slate-600">{row.platform || <span className="text-rose-500">Missing</span>}</td>
                        <td className="px-3 py-2.5 text-slate-500">{row.creativeType}</td>
                        <td className="px-3 py-2.5 text-blue-700">{row.callToAction || '—'}</td>
                        <td className="px-3 py-2.5">
                          {row.valid ? (
                            <span className="text-emerald-700 inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Ready</span>
                          ) : (
                            <span className="text-rose-700 font-medium">{row.errors.join('; ')}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Final Import Summary */}
        {summary && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-emerald-900">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Import Summary
              </div>
              <div className="flex gap-2">
                <Badge variant="emerald">{summary.importedCount} Succeeded</Badge>
                <Badge variant="rose">{summary.failedCount} Failed</Badge>
                {summary.analyzedCount > 0 && <Badge variant="violet">{summary.analyzedCount} NLP Analyzed</Badge>}
              </div>
            </div>
            {summary.failedRows?.length > 0 && (
              <div className="rounded-xl bg-white border border-rose-200 p-3 text-xs space-y-1">
                <p className="flex items-center gap-1.5 font-semibold text-rose-700">
                  <AlertCircle className="h-3.5 w-3.5" /> Failed / Skipped Rows:
                </p>
                <ul className="list-disc pl-5 text-slate-600 space-y-0.5">
                  {summary.failedRows.map((f, i) => (
                    <li key={i}>Row #{f.rowNumber} ({f.brand}): {f.reason}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
