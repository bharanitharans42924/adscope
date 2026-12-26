import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Radar, ShieldCheck, Sparkles, BarChart3, FileText, Loader2, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', organization: '', jobTitle: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
        showToast('Welcome back to AdScope.');
      } else {
        await register(form);
        showToast('Account created! Welcome to AdScope.');
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left Brand Showcase */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-navy-900 p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-lg">
            <Radar className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">AdScope</h1>
            <p className="text-xs font-medium uppercase tracking-widest text-blue-300">
              Advertising Research Platform
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/25 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-blue-300">
            <Sparkles className="h-3.5 w-3.5" />
            Competitor Advertising Intelligence
          </span>
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            Turn competitor ads into{' '}
            <span className="bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
              clear strategic insights.
            </span>
          </h2>
          <p className="text-base leading-relaxed text-slate-300">
            Collect permitted advertisements via CSV, public APIs, or manual entry. Run NLP message classification,
            compare brand positioning side-by-side, and export executive PDF reports.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            {[
              { icon: Sparkles, title: 'Python NLP Engine', desc: 'TF-IDF Naive Bayes message classification & extraction' },
              { icon: BarChart3, title: 'Brand Benchmarking', desc: 'Compare CTAs, offers, formats & activity over time' },
              { icon: FileText, title: 'PDF Reporting', desc: 'Download formatted multi-section intelligence reports' },
              { icon: ShieldCheck, title: 'Permitted Sources', desc: 'Official APIs, CSV import & manual curation only' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-2xl border border-slate-800 bg-navy-800/70 p-4 backdrop-blur-sm">
                <Icon className="mb-2 h-5 w-5 text-blue-400" />
                <p className="text-sm font-semibold text-white">{title}</p>
                <p className="mt-0.5 text-xs leading-snug text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          AdScope &copy; {new Date().getFullYear()} &middot; Advertising Research &amp; Analysis Platform
        </p>
      </div>

      {/* Right Auth Form */}
      <div className="flex flex-col items-center justify-center bg-slate-50 px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
              <Radar className="h-5 w-5" />
            </div>
            <span className="text-xl font-extrabold text-slate-900">AdScope</span>
          </div>

          <div className="card p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {mode === 'login' ? 'Sign in to AdScope' : 'Create your account'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {mode === 'login'
                  ? 'Access your advertising research workspace.'
                  : 'Start collecting and analyzing competitor advertisements.'}
              </p>
            </div>

            {/* Tab switcher */}
            <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                className={`rounded-lg py-2 text-sm font-semibold transition ${
                  mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); }}
                className={`rounded-lg py-2 text-sm font-semibold transition ${
                  mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="label">Full Name *</label>
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      className="input"
                      placeholder="Alex Rivera"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label">Organization</label>
                      <input
                        name="organization"
                        value={form.organization}
                        onChange={handleChange}
                        className="input"
                        placeholder="Research Lab / University"
                      />
                    </div>
                    <div>
                      <label className="label">Role</label>
                      <input
                        name="jobTitle"
                        value={form.jobTitle}
                        onChange={handleChange}
                        className="input"
                        placeholder="Analyst"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="label">Email Address *</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  className="input"
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div>
                <label className="label">Password *</label>
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  className="input"
                  placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                  minLength={mode === 'register' ? 6 : undefined}
                  required
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full py-3">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
