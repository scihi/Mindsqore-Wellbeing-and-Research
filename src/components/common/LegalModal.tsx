import React from 'react';
import { X, ShieldCheck, FileText } from 'lucide-react';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'privacy' | 'terms' | null;
}

export function LegalModal({ isOpen, onClose, type }: LegalModalProps) {
  if (!isOpen || !type) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-3xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOP HEADER WITH CLOSE BUTTON */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/80 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-2xl ${type === 'privacy' ? 'bg-sky-100 text-sky-700' : 'bg-indigo-100 text-indigo-700'}`}>
              {type === 'privacy' ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <FileText className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-sans">
                {type === 'privacy' ? 'Privacy Safeguard Policy' : 'Terms of Screening Service'}
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                {type === 'privacy' ? 'MindSqore Data Protection & Consent Guidelines' : 'Platform Usage & Screening Terms'}
              </p>
            </div>
          </div>

          {/* TOP CLOSE BUTTON */}
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-full transition cursor-pointer flex items-center justify-center"
            title="Close"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* SCROLLABLE BODY CONTENT */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-600 leading-relaxed font-sans">
          {type === 'privacy' && (
            <div className="space-y-6">
              <div className="bg-sky-50/60 border border-sky-100 rounded-2xl p-4 text-slate-700">
                <p className="font-semibold text-slate-900 mb-1">Your privacy and research integrity are fundamental to MindSqore.</p>
                <p>MindSqore is designed to support psychological well-being, scientific research, and responsible data management while respecting participant privacy and informed consent.</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Information We Collect</h3>
                <p className="mb-2">Depending on how you use MindSqore, we may collect:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Basic account information (such as username, email, and profile details)</li>
                  <li>Research profile information voluntarily provided by you</li>
                  <li>Responses to psychological assessments and questionnaires</li>
                  <li>Study participation records</li>
                  <li>Assessment completion history</li>
                  <li>Technical information necessary to maintain platform security and functionality</li>
                </ul>
                <p className="mt-2 font-medium text-slate-700">Only information required for the intended purpose is collected.</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Your Assessment Data</h3>
                <p className="mb-2">Assessment responses remain associated with your account unless you explicitly participate in a research study where you have provided informed consent.</p>
                <p className="mb-1 font-medium text-slate-800">Assessment scores are used to provide:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Personal insights</li>
                  <li>Longitudinal progress tracking</li>
                  <li>Completion history</li>
                  <li>Research participation eligibility (where applicable)</li>
                </ul>
                <p className="mt-2 font-medium text-slate-800">Assessment results are not shared with researchers without your consent.</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Research Participation</h3>
                <p className="mb-2">Participation in research studies is voluntary.</p>
                <p className="mb-1 font-medium text-slate-800">Before joining a study, you will be informed of:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>The purpose of the research</li>
                  <li>Information requested</li>
                  <li>Profile variables being used</li>
                  <li>Required assessments</li>
                  <li>Consent requirements</li>
                </ul>
                <p className="mt-2 font-medium text-slate-800">Only information that you explicitly agree to share will be made available to researchers.</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Research Profile</h3>
                <p className="mb-2">Your Research Profile is designed to reduce repetitive data entry across multiple studies.</p>
                <p className="mb-1 font-medium text-slate-800">You remain in control of:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Your personal information</li>
                  <li>Profile updates</li>
                  <li>Consent preferences</li>
                  <li>Research participation</li>
                </ul>
                <p className="mt-2 font-medium text-slate-700">You may update your profile at any time.</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Data Security</h3>
                <p className="mb-2">MindSqore uses secure authentication and access controls to protect user accounts and research data.</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Only authorized users can access information relevant to their role.</li>
                  <li>Researchers cannot modify participant profiles.</li>
                  <li>Participants cannot access confidential research data belonging to other researchers.</li>
                  <li>Administrative privileges are restricted to platform management.</li>
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Data Usage</h3>
                <p className="mb-2">Your information may be used to:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Deliver psychological assessments</li>
                  <li>Calculate assessment scores</li>
                  <li>Support longitudinal tracking</li>
                  <li>Enable participation in research studies</li>
                  <li>Improve platform functionality</li>
                  <li>Generate anonymized research datasets where appropriate and consented</li>
                </ul>
                <p className="mt-2 font-bold text-slate-800">MindSqore does not sell personal information.</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Your Rights</h3>
                <p className="mb-1 font-medium text-slate-800">You have the ability to:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>View your stored profile information</li>
                  <li>Update your profile</li>
                  <li>Control research-sharing preferences</li>
                  <li>Withdraw from future research participation where applicable</li>
                  <li>Request deletion of your account in accordance with applicable policies</li>
                </ul>
              </div>

              <div className="bg-slate-100/80 border border-slate-200 rounded-2xl p-4 text-slate-700 space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Important Notice</h3>
                <p>MindSqore is intended to promote responsible psychological assessment and scientific research.</p>
                <p>We are committed to transparency, participant autonomy, and ethical handling of research data.</p>
                <p className="font-medium text-slate-900 pt-1">By continuing to use MindSqore, you acknowledge that you have read and understood this Privacy Safeguard Policy.</p>
              </div>
            </div>
          )}

          {type === 'terms' && (
            <div className="space-y-6">
              <div className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-4 text-slate-700">
                <p className="font-bold text-slate-900 mb-1">Welcome to MindSqore.</p>
                <p>MindSqore provides psychological screening tools, research participation services, and assessment management designed for educational, research, and personal well-being purposes.</p>
                <p className="mt-1 font-medium">Please read the following carefully before using the platform.</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Purpose of MindSqore</h3>
                <p className="mb-2 font-medium text-slate-800">MindSqore provides:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Psychological questionnaires</li>
                  <li>Mental well-being screening tools</li>
                  <li>Research participation opportunities</li>
                  <li>Longitudinal assessment tracking</li>
                  <li>Research profile management</li>
                  <li>Scientific data collection and analysis for authorized researchers</li>
                </ul>
                <p className="mt-2 font-semibold text-slate-800">The platform is intended to support psychological understanding and research—not replace professional healthcare.</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Screening Is Not a Clinical Diagnosis</h3>
                <p className="mb-2">Psychological assessments available on MindSqore are screening instruments.</p>
                <p className="mb-1 font-medium text-slate-800">Results:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>are informational,</li>
                  <li>should be interpreted carefully,</li>
                  <li>do not constitute a medical diagnosis,</li>
                  <li>should not replace evaluation by qualified mental health professionals.</li>
                </ul>
                <p className="mt-2 text-slate-700">If your results suggest significant psychological distress, consider seeking support from an appropriately qualified healthcare professional.</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Research Participation</h3>
                <p className="mb-2">Participation in research studies is entirely voluntary.</p>
                <p className="mb-1 font-medium text-slate-800">Before participating, you will be informed about:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Study purpose</li>
                  <li>Data collection</li>
                  <li>Profile information requested</li>
                  <li>Required assessments</li>
                  <li>Consent requirements</li>
                </ul>
                <p className="mt-2 text-slate-700">You may decline participation if you do not agree with the study requirements.</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Participant Responsibilities</h3>
                <p className="mb-1 font-medium text-slate-800">Users are expected to:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Provide accurate information whenever possible.</li>
                  <li>Complete assessments honestly.</li>
                  <li>Respect the integrity of research studies.</li>
                  <li>Avoid intentionally submitting misleading or fraudulent responses.</li>
                  <li>Maintain the security of their account credentials.</li>
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Research Integrity</h3>
                <p className="mb-1 font-medium text-slate-800">Researchers using MindSqore are responsible for:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Designing ethical studies.</li>
                  <li>Obtaining appropriate approvals where required.</li>
                  <li>Respecting participant privacy.</li>
                  <li>Using collected information responsibly.</li>
                  <li>Following applicable institutional or legal research requirements.</li>
                </ul>
                <p className="mt-2 text-slate-600">MindSqore provides research infrastructure but does not automatically verify the ethical approval status of every study.</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Platform Availability</h3>
                <p className="mb-1">MindSqore is continuously evolving.</p>
                <p className="mb-1 font-medium text-slate-800">Features may be:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>improved,</li>
                  <li>updated,</li>
                  <li>expanded,</li>
                  <li>temporarily unavailable during maintenance.</li>
                </ul>
                <p className="mt-2 text-slate-700">Reasonable efforts will be made to maintain platform stability and data integrity.</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Acceptable Use</h3>
                <p className="mb-1 font-medium text-slate-800">Users must not:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Attempt unauthorized access.</li>
                  <li>Interfere with platform operation.</li>
                  <li>Manipulate assessment results.</li>
                  <li>Submit automated or fraudulent responses.</li>
                  <li>Misuse research data.</li>
                  <li>Use the platform for unlawful purposes.</li>
                </ul>
                <p className="mt-2 font-medium text-rose-700">Accounts violating these principles may be restricted or suspended.</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Limitation of Service</h3>
                <p className="mb-2">MindSqore is intended to support psychological screening and research workflows.</p>
                <p className="mb-2">Although considerable effort is made to ensure accuracy, no software system can guarantee error-free operation under all circumstances.</p>
                <p className="font-medium text-slate-800">Users remain responsible for appropriately interpreting assessment results and research findings.</p>
              </div>

              <div className="bg-slate-100/80 border border-slate-200 rounded-2xl p-4 text-slate-700 space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Acceptance</h3>
                <p className="font-medium text-slate-800">By using MindSqore, you acknowledge that you:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>understand the purpose of the platform,</li>
                  <li>understand the limitations of psychological screening,</li>
                  <li>agree to use the platform responsibly,</li>
                  <li>consent to these Terms of Screening Service.</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM FOOTER */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
          <span className="text-[11px] text-slate-400 font-medium">MindSqore Governance &amp; Research Compliance</span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition shadow cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
