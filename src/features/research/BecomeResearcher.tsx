import React, { useState } from 'react';
import { motion } from 'motion/react';
import { User, PortalContext } from '../../types';
import { authService } from '../../services/researchBackend';
import { BookOpen, Building, CheckCircle2, ChevronRight, Lock } from 'lucide-react';

interface BecomeResearcherProps {
  currentUser: User;
  onUpgrade: (updatedUser: User) => void;
  onCancel: () => void;
}

export function BecomeResearcher({ currentUser, onUpgrade, onCancel }: BecomeResearcherProps) {
  const [step, setStep] = useState(1);
  const [org, setOrg] = useState('');
  const [intendedUse, setIntendedUse] = useState('');
  const [agree, setAgree] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleComplete = async () => {
    setIsSubmitting(true);
    setError('');
    try {
      const updatedUser = await authService.upgradeResearcher(org, intendedUse);
      onUpgrade(updatedUser);
    } catch (err: any) {
      setError(err.message || 'Failed to activate research portal.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-12 px-4 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden"
      >
        <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950 p-8 text-white relative overflow-hidden border-b border-white/10">
          <div className="absolute -right-16 -top-16 w-48 h-48 bg-purple-500/10 blur-[60px] rounded-full pointer-events-none"></div>
          <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-400/20 inline-block mb-3 font-sans">
            Institutional Research Access
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2 font-sans">Become a MindSqore Researcher</h2>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-xl font-sans">
            Unlock the MindSqore Research Portal to design custom studies, deploy assessment batteries, collect participant cohort data, and execute advanced psychometric analysis.
          </p>
        </div>

        <div className="p-8">
          {step === 1 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">Researcher Profile</h3>
                <p className="text-sm text-slate-600 mb-4">
                  Please provide details about your organization and how you intend to use the platform.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Organization / Institution</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Building className="h-5 w-5 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    value={org}
                    onChange={(e) => setOrg(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-xl focus:ring-purple-500 focus:border-purple-500 text-slate-900"
                    placeholder="e.g. University of Example"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Intended Use</label>
                <textarea
                  value={intendedUse}
                  onChange={(e) => setIntendedUse(e.target.value)}
                  rows={3}
                  className="block w-full p-3 border border-slate-200 rounded-xl focus:ring-purple-500 focus:border-purple-500 text-slate-900"
                  placeholder="e.g. Clinical trials for anxiety reduction, Academic psychology research..."
                />
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button onClick={onCancel} className="px-4 py-2 text-slate-600 hover:text-slate-900 font-medium">
                  Cancel
                </button>
                <button
                  onClick={() => setStep(2)}
                  disabled={!org || !intendedUse}
                  className="px-6 py-2 bg-purple-600 text-white rounded-full font-semibold hover:bg-purple-700 transition disabled:opacity-50 flex items-center gap-2"
                >
                  Continue <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">Data Privacy & Ethics</h3>
                <p className="text-sm text-slate-600 mb-4">
                  As a researcher, you are responsible for the data you collect and must adhere to our ethical guidelines.
                </p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 space-y-4">
                <div className="flex gap-3">
                  <Lock className="w-5 h-5 text-purple-600 flex-shrink-0" />
                  <p className="text-sm text-slate-700">
                    <strong>Data Ownership:</strong> You retain ownership of anonymized research data, but participants own their personal identity records.
                  </p>
                </div>
                <div className="flex gap-3">
                  <CheckCircle2 className="w-5 h-5 text-purple-600 flex-shrink-0" />
                  <p className="text-sm text-slate-700">
                    <strong>Ethical Conduct:</strong> You agree to only use the platform for IRB-approved or ethically sound research, and will not use it for deceptive practices.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="agree"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                  className="mt-1 h-4 w-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500"
                />
                <label htmlFor="agree" className="text-sm text-slate-600">
                  I have read and agree to the Mind Sqore Researcher Terms of Service and Ethical Guidelines. I confirm that I am authorized to conduct research on behalf of my organization.
                </label>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button onClick={() => setStep(1)} className="px-4 py-2 text-slate-600 hover:text-slate-900 font-medium">
                  Back
                </button>
                <button
                  onClick={handleComplete}
                  disabled={!agree || isSubmitting}
                  className="px-6 py-2 bg-purple-600 text-white rounded-full font-semibold hover:bg-purple-700 transition disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting ? 'Activating...' : 'Activate Research Portal'}
                </button>
                {error && <p className="text-red-500 text-sm mt-2">{error}</p>}

              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
