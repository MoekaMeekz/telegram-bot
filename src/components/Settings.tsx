import React, { useState, useEffect } from 'react';
import { collection, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Save, Shield, Zap, Bell, Sliders } from 'lucide-react';

import { handleFirestoreError, OperationType } from '../utils/errorHandlers';

export default function Settings() {
  const [settings, setSettings] = useState({
    toxicityThreshold: 0.7,
    autoBan: false,
    welcomeMessage: 'Welcome to the group! Please follow the rules.',
    enabled: true
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchSettings() {
      const path = 'settings/default';
      try {
        const docRef = doc(db, 'settings', 'default');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setSettings(docSnap.data() as any);
        }
        setError(null);
      } catch (e) {
        const info = handleFirestoreError(e, OperationType.GET, path);
        setError(info.error);
      } finally {
        setLoading(false);
      }
    }
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const path = 'settings/default';
    try {
      await setDoc(doc(db, 'settings', 'default'), settings);
      alert('Settings saved successfully!');
      setError(null);
    } catch (e) {
      const info = handleFirestoreError(e, OperationType.WRITE, path);
      setError(info.error);
      alert('Failed to save settings: ' + info.error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64 text-zinc-500">Loading settings...</div>;

  return (
    <div className="max-w-3xl space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-2">Bot Settings</h2>
          <p className="text-zinc-400">Configure how TeleGuard AI protects your group.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold py-3 px-6 rounded-xl flex items-center gap-2 transition-all disabled:opacity-50"
        >
          <Save className="w-5 h-5" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </header>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-center gap-3 text-red-500 text-sm">
          <Shield className="w-5 h-5 flex-shrink-0" />
          <div>
            <span className="font-bold">Configuration Error:</span> {error}. 
            Please check your administrator permissions.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {/* AI Sensitivity */}
        <section className="bg-[#0f0f0f] border border-white/5 p-8 rounded-3xl">
          <div className="flex items-center gap-3 mb-6">
            <Zap className="w-5 h-5 text-emerald-500" />
            <h3 className="text-lg font-semibold">AI Sensitivity</h3>
          </div>
          <div className="space-y-6">
            <div>
              <div className="flex justify-between mb-4">
                <label className="text-sm font-medium text-zinc-300">Toxicity Threshold</label>
                <span className="text-sm font-mono text-emerald-500">{(settings.toxicityThreshold * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="0.9"
                step="0.05"
                value={settings.toxicityThreshold}
                onChange={(e) => setSettings({ ...settings, toxicityThreshold: parseFloat(e.target.value) })}
                className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
              <p className="mt-2 text-xs text-zinc-500">Lower values are more aggressive. Recommended: 0.7</p>
            </div>
          </div>
        </section>

        {/* Automation */}
        <section className="bg-[#0f0f0f] border border-white/5 p-8 rounded-3xl">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="w-5 h-5 text-emerald-500" />
            <h3 className="text-lg font-semibold">Automation Rules</h3>
          </div>
          <div className="space-y-6">
            <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
              <div>
                <div className="font-medium">Auto-Ban Severe Violations</div>
                <div className="text-xs text-zinc-500">Automatically ban users for extreme toxicity or hate speech.</div>
              </div>
              <button
                onClick={() => setSettings({ ...settings, autoBan: !settings.autoBan })}
                className={`w-12 h-6 rounded-full transition-all relative ${settings.autoBan ? 'bg-emerald-500' : 'bg-zinc-700'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.autoBan ? 'left-7' : 'left-1'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
              <div>
                <div className="font-medium">Bot Enabled</div>
                <div className="text-xs text-zinc-500">Temporarily disable moderation without losing settings.</div>
              </div>
              <button
                onClick={() => setSettings({ ...settings, enabled: !settings.enabled })}
                className={`w-12 h-6 rounded-full transition-all relative ${settings.enabled ? 'bg-emerald-500' : 'bg-zinc-700'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.enabled ? 'left-7' : 'left-1'}`} />
              </button>
            </div>
          </div>
        </section>

        {/* Messaging */}
        <section className="bg-[#0f0f0f] border border-white/5 p-8 rounded-3xl">
          <div className="flex items-center gap-3 mb-6">
            <Bell className="w-5 h-5 text-emerald-500" />
            <h3 className="text-lg font-semibold">Messaging</h3>
          </div>
          <div className="space-y-4">
            <label className="text-sm font-medium text-zinc-300">Welcome Message</label>
            <textarea
              value={settings.welcomeMessage}
              onChange={(e) => setSettings({ ...settings, welcomeMessage: e.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm focus:outline-none focus:border-emerald-500 transition-all h-32"
              placeholder="Enter welcome message..."
            />
          </div>
        </section>
      </div>
    </div>
  );
}
