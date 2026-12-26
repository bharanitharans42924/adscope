import { useState, useEffect } from 'react';
import { User, Lock, Sliders, Save, Loader2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PLATFORMS } from '../utils/constants';

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState({ name: '', organization: '', jobTitle: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingPwd, setSavingPwd] = useState(false);

  const [prefs, setPrefs] = useState({
    defaultPlatform: 'Meta (Facebook)',
    autoAnalyzeOnImport: true,
    itemsPerPage: 12,
    reportAuthorTitle: 'AdScope Research Analyst',
    compactTables: false,
    includeAiDisclaimer: true,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    if (!user) return;
    setProfile({
      name: user.name || '',
      organization: user.organization || '',
      jobTitle: user.jobTitle || '',
    });
    if (user.preferences) {
      setPrefs((prev) => ({ ...prev, ...user.preferences }));
    }
  }, [user]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/settings/profile', profile);
      setUser(data.user);
      showToast(data.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPwd(true);
    try {
      const { data } = await api.put('/settings/password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      showToast(data.message);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  const handlePrefsSave = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const { data } = await api.put('/settings/preferences', prefs);
      setUser(data.user);
      showToast(data.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Manage your profile, account security, and research platform preferences.</p>
      </div>

      {/* Profile */}
      <form onSubmit={handleProfileSave} className="card p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <User className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">User Profile</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Full Name *</label>
            <input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="input" required />
          </div>
          <div>
            <label className="label">Email Address</label>
            <input value={user?.email || ''} className="input bg-slate-50 text-slate-500" disabled />
          </div>
          <div>
            <label className="label">Organization / University</label>
            <input value={profile.organization} onChange={(e) => setProfile({ ...profile, organization: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label">Job Title / Role</label>
            <input value={profile.jobTitle} onChange={(e) => setProfile({ ...profile, jobTitle: e.target.value })} className="input" />
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Profile
          </button>
        </div>
      </form>

      {/* Password Management */}
      <form onSubmit={handlePasswordSave} className="card p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Lock className="h-5 w-5 text-violet-600" />
          <h2 className="text-base font-bold text-slate-900">Password Management</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Current Password *</label>
            <input type="password" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} className="input" required />
          </div>
          <div>
            <label className="label">New Password *</label>
            <input type="password" value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} className="input" minLength={6} required />
          </div>
          <div>
            <label className="label">Confirm New Password *</label>
            <input type="password" value={passwords.confirmPassword} onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })} className="input" minLength={6} required />
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={savingPwd} className="btn-primary">
            {savingPwd ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            Update Password
          </button>
        </div>
      </form>

      {/* Application Preferences */}
      <form onSubmit={handlePrefsSave} className="card p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Sliders className="h-5 w-5 text-emerald-600" />
          <h2 className="text-base font-bold text-slate-900">Application Preferences</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Default Platform</label>
            <select value={prefs.defaultPlatform} onChange={(e) => setPrefs({ ...prefs, defaultPlatform: e.target.value })} className="input">
              {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Items Per Page</label>
            <input type="number" min={5} max={100} value={prefs.itemsPerPage} onChange={(e) => setPrefs({ ...prefs, itemsPerPage: Number(e.target.value) })} className="input" />
          </div>
          <div>
            <label className="label">Report Author Title</label>
            <input value={prefs.reportAuthorTitle} onChange={(e) => setPrefs({ ...prefs, reportAuthorTitle: e.target.value })} className="input" />
          </div>
        </div>
        <div className="space-y-2.5 pt-1 text-sm text-slate-700">
          <label className="flex items-center gap-2.5">
            <input type="checkbox" checked={prefs.autoAnalyzeOnImport} onChange={(e) => setPrefs({ ...prefs, autoAnalyzeOnImport: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-blue-600" />
            Automatically run Python NLP analysis when adding or importing advertisements
          </label>
          <label className="flex items-center gap-2.5">
            <input type="checkbox" checked={prefs.includeAiDisclaimer} onChange={(e) => setPrefs({ ...prefs, includeAiDisclaimer: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-blue-600" />
            Include AI/NLP interpretation disclaimer in generated PDF reports
          </label>
          <label className="flex items-center gap-2.5">
            <input type="checkbox" checked={prefs.compactTables} onChange={(e) => setPrefs({ ...prefs, compactTables: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-blue-600" />
            Use compact density for advertisement tables
          </label>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={savingPrefs} className="btn-primary">
            {savingPrefs ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Preferences
          </button>
        </div>
      </form>
    </div>
  );
}
