import React, { useState, useEffect } from 'react';
import { Shield, Save, Check, RefreshCw, Lock } from 'lucide-react';
import { ProfileAssessmentConfig, AssessmentAdminStatus } from '../../types/researchProfile';

interface ProfileAssessmentManagerProps {
  triggerNotification?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ProfileAssessmentManager({ triggerNotification }: ProfileAssessmentManagerProps) {
  const [configs, setConfigs] = useState<ProfileAssessmentConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('ms_session_token') || '';
      const res = await fetch('/api/admin/profile-assessments', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setConfigs(data.configs || []);
      }
    } catch (err) {
      triggerNotification?.("Error loading profile assessment configurations", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateConfig = async (config: ProfileAssessmentConfig) => {
    setSavingId(config.id);
    try {
      const token = localStorage.getItem('ms_session_token') || '';
      const res = await fetch(`/api/admin/profile-assessments/${config.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          status: config.status,
          displayOrder: config.displayOrder,
          reassessmentIntervalDays: config.reassessmentIntervalDays
        })
      });
      const data = await res.json();
      if (data.success) {
        triggerNotification?.(`Updated configuration for ${config.abbreviation}`, "success");
      } else {
        triggerNotification?.(data.error || "Failed to update config", "error");
      }
    } catch (err) {
      triggerNotification?.("Failed to save config", "error");
    } finally {
      setSavingId(null);
    }
  };

  const updateLocalState = (id: string, field: keyof ProfileAssessmentConfig, value: any) => {
    setConfigs(prev => prev.map(c => c.id === id ? { ...c, [field]: value } : c));
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-400 text-xs font-medium">
        Loading Assessment Configurations...
      </div>
    );
  }

  return (
    <div className="space-y-6 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
      <div className="flex justify-between items-center flex-wrap gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-sky-600" />
            <h3 className="text-lg font-bold text-slate-900">Profile Assessment Configuration Manager</h3>
          </div>
          <p className="text-slate-500 text-xs mt-0.5">
            Admin control for standardized longitudinal assessments. Assessment questions and scoring logic are code-defined.
          </p>
        </div>

        <button
          onClick={fetchConfigs}
          className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 text-[10px] uppercase font-extrabold tracking-wider">
              <th className="px-4 py-3">Assessment Title</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Display Order</th>
              <th className="px-4 py-3">Reassessment Interval (Days)</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {configs.map(cfg => (
              <tr key={cfg.id} className="hover:bg-slate-50/80 transition">
                <td className="px-4 py-4">
                  <div className="font-bold text-slate-900 flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-mono text-[10px] rounded font-extrabold">
                      {cfg.abbreviation}
                    </span>
                    <span>{cfg.title}</span>
                  </div>
                  <p className="text-slate-400 text-[11px] mt-0.5 max-w-md">{cfg.description}</p>
                </td>

                <td className="px-4 py-4">
                  <select
                    value={cfg.status}
                    onChange={(e) => updateLocalState(cfg.id, 'status', e.target.value as AssessmentAdminStatus)}
                    className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold bg-white focus:ring-2 focus:ring-sky-500 cursor-pointer"
                  >
                    <option value="published">Published</option>
                    <option value="suggested">Suggested</option>
                    <option value="required">Required for Profile</option>
                    <option value="hidden">Hidden</option>
                    <option value="archived">Archived</option>
                    <option value="disabled">Disabled</option>
                  </select>
                </td>

                <td className="px-4 py-4">
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={cfg.displayOrder}
                    onChange={(e) => updateLocalState(cfg.id, 'displayOrder', Number(e.target.value))}
                    className="w-20 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold"
                  />
                </td>

                <td className="px-4 py-4">
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={cfg.reassessmentIntervalDays}
                    onChange={(e) => updateLocalState(cfg.id, 'reassessmentIntervalDays', Number(e.target.value))}
                    className="w-24 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold"
                  />
                </td>

                <td className="px-4 py-4 text-right">
                  <button
                    onClick={() => handleUpdateConfig(cfg)}
                    disabled={savingId === cfg.id}
                    className="px-4 py-1.5 bg-slate-900 hover:bg-sky-600 text-white font-bold text-xs rounded-lg transition shadow cursor-pointer inline-flex items-center gap-1.5"
                  >
                    {savingId === cfg.id ? (
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>Save</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
