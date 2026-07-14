import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { 
  User as UserIcon, 
  Settings as SettingsIcon, 
  Download, 
  Upload, 
  Trash2, 
  Save, 
  Sun, 
  Moon, 
  Laptop,
  CheckCircle,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ConfirmModal } from '../components/ConfirmModal';

export const Settings: React.FC = () => {
  const { user, token, updateUser, toggleTheme, logout } = useAuth();
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);

  // Confirmation states
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText: string;
    isDestructive: boolean;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    isDestructive: false,
    onConfirm: () => {}
  });

  const { register, handleSubmit } = useForm({
    defaultValues: {
      username: user?.username || '',
      email: user?.email || '',
      currency: user?.currency || 'USD',
      dateFormat: user?.dateFormat || 'YYYY-MM-DD',
      timeFormat: user?.timeFormat || '24h',
      language: user?.language || 'en'
    }
  });

  const onSubmit = async (data: any) => {
    setLoading(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.message || 'Failed to update preferences');
      }

      updateUser(resData);
      setSuccessMsg('Settings updated and synced successfully.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = () => {
    setConfirmConfig({
      isOpen: true,
      title: 'Delete Account?',
      message: 'WARNING: THIS IS IRREVERSIBLE. Are you sure you want to permanently delete your account and all recorded transactions?',
      confirmText: 'Delete Account',
      isDestructive: true,
      onConfirm: async () => {
        try {
          const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/delete-account`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
          });

          if (response.ok) {
            setSuccessMsg('Your account has been deleted.');
            logout();
          }
        } catch (err) {
          console.error(err);
        }
      }
    });
  };

  // BACKUP EXPORT SYSTEM (JSON BLOB DOWNLOAD)
  const handleExportBackup = async () => {
    if (!token) return;
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const expRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/expenses?limit=1000`, { headers });
      const expData = await expRes.json();
      
      const incRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/income?limit=1000`, { headers });
      const incData = await incRes.json();

      const backupObj = {
        exporter: 'Ledge Premium Backup',
        exportedAt: new Date().toISOString(),
        expenses: expData.expenses || [],
        incomes: incData.incomes || []
      };

      const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ledge_backup_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export backup:', err);
    }
  };

  // BACKUP IMPORT SYSTEM (FILE READER)
  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;

    setConfirmConfig({
      isOpen: true,
      title: 'Import Backup?',
      message: 'Importing backup records will append them to your current financial ledger. Do you want to proceed?',
      confirmText: 'Import',
      isDestructive: false,
      onConfirm: () => {
        executeImportBackup(file);
      }
    });
  };

  const executeImportBackup = async (file: File) => {
    setImporting(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        const { expenses = [], incomes = [] } = json;

        // Loop and POST expenses
        for (const exp of expenses) {
          await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/expenses`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              amount: exp.amount,
              category: exp.category?._id || exp.category,
              description: exp.description,
              paymentMethod: exp.paymentMethod || 'Cash',
              date: exp.date,
              time: exp.time,
              notes: exp.notes,
              tags: exp.tags
            })
          });
        }

        // Loop and POST incomes
        for (const inc of incomes) {
          await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/income`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              amount: inc.amount,
              category: inc.category,
              description: inc.description,
              date: inc.date,
              notes: inc.notes
            })
          });
        }

        setSuccessMsg('Backup database records restored successfully!');
      } catch (err) {
        setErrorMsg('Invalid JSON file format. Restore failed.');
      } finally {
        setImporting(false);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight">Settings</h2>
        <p className="text-muted-foreground text-sm">Configure your personal finance preferences, currency, and data backups.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile and Preferences Panel */}
        <div className="p-6 rounded-2xl border border-border bg-card shadow-premium lg:col-span-2 space-y-6">
          <h3 className="font-bold text-sm flex items-center space-x-2 border-b border-border pb-3">
            <UserIcon className="w-4 h-4 text-primary" />
            <span>Profile & Account Preferences</span>
          </h3>

          {successMsg && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs font-semibold flex items-center">
              <CheckCircle className="w-4 h-4 mr-2" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-4 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Username</label>
                <input 
                  type="text" 
                  {...register('username', { required: true })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:ring-2 focus:ring-primary/40 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Email Address</label>
                <input 
                  type="email" 
                  {...register('email', { required: true })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:ring-2 focus:ring-primary/40 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Currency</label>
                <select 
                  {...register('currency')}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none"
                >
                  <option value="USD" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">USD ($)</option>
                  <option value="EUR" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">EUR (€)</option>
                  <option value="GBP" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">GBP (£)</option>
                  <option value="INR" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">INR (₹)</option>
                  <option value="JPY" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">JPY (¥)</option>
                  <option value="CAD" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">CAD (C$)</option>
                  <option value="AUD" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">AUD (A$)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Date Format</label>
                <select 
                  {...register('dateFormat')}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none"
                >
                  <option value="YYYY-MM-DD" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">YYYY-MM-DD</option>
                  <option value="DD-MM-YYYY" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">DD-MM-YYYY</option>
                  <option value="MM/DD/YYYY" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">MM/DD/YYYY</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Time Format</label>
                <select 
                  {...register('timeFormat')}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:outline-none"
                >
                  <option value="12h" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">12-hour (AM/PM)</option>
                  <option value="24h" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">24-hour</option>
                </select>
              </div>
            </div>

            {/* Theme selection shortcuts */}
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2">Display Theme</label>
              <div className="flex space-x-2">
                {(['light', 'dark', 'system'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleTheme(t)}
                    className={`flex-1 py-2 px-3 border border-border rounded-xl text-xs font-semibold capitalize flex items-center justify-center space-x-1.5 transition-all ${
                      user?.theme === t 
                        ? 'bg-primary text-primary-foreground border-primary shadow-md shadow-primary/10' 
                        : 'bg-background hover:bg-secondary text-foreground'
                    }`}
                  >
                    {t === 'light' && <Sun className="w-4 h-4" />}
                    {t === 'dark' && <Moon className="w-4 h-4" />}
                    {t === 'system' && <Laptop className="w-4 h-4" />}
                    <span>{t}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="py-2.5 px-4 bg-primary text-primary-foreground hover:bg-primary/95 text-xs font-semibold rounded-xl flex items-center justify-center space-x-2 shadow-lg shadow-primary/20 disabled:opacity-75 transition-all"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save & Sync Settings</span>
            </button>
          </form>
        </div>

        {/* Data Backup & Disaster Recovery Panels */}
        <div className="space-y-6">
          {/* Backup Panel */}
          <div className="p-6 rounded-2xl border border-border bg-card shadow-premium space-y-4">
            <h3 className="font-bold text-sm flex items-center space-x-2 border-b border-border pb-3">
              <SettingsIcon className="w-4 h-4 text-primary" />
              <span>Data Portability</span>
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Download your full transactions ledger records locally as a JSON backup, or import a previously exported file to overwrite or append logs.
            </p>

            <div className="space-y-3.5 pt-2">
              <button 
                onClick={handleExportBackup}
                className="w-full py-2.5 bg-secondary text-foreground hover:bg-secondary/80 border border-border rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Export JSON Backup</span>
              </button>

              <label className="w-full py-2.5 bg-secondary text-foreground hover:bg-secondary/80 border border-border rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 cursor-pointer transition-all">
                {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                <span>Import JSON Backup</span>
                <input 
                  type="file" 
                  accept=".json" 
                  onChange={handleImportBackup} 
                  className="hidden" 
                  disabled={importing}
                />
              </label>
            </div>
          </div>

          {/* Account Delete Danger Zone */}
          <div className="p-6 rounded-2xl border border-rose-500/20 bg-rose-500/5 shadow-premium space-y-4">
            <h3 className="font-bold text-sm text-rose-500 flex items-center space-x-2 border-b border-rose-500/10 pb-3">
              <AlertTriangle className="w-4 h-4" />
              <span>Danger Zone</span>
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Deleting your account is permanent. All expenses, income logs, category lists, goal progressions, and subscriptions are wiped from our servers immediately.
            </p>

            <button 
              onClick={handleDeleteAccount}
              className="w-full py-2.5 bg-rose-500 text-white hover:bg-rose-600 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all shadow-md shadow-rose-500/15"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete My Account</span>
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmConfig.isOpen}
        onClose={() => setConfirmConfig(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmConfig.onConfirm}
        title={confirmConfig.title}
        message={confirmConfig.message}
        confirmText={confirmConfig.confirmText}
        cancelText="Cancel"
        isDestructive={confirmConfig.isDestructive}
      />
    </div>
  );
};
export default Settings;
