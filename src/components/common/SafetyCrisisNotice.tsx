import React from 'react';
import { AlertTriangle, PhoneCall, MessageSquare, Globe, HeartHandshake } from 'lucide-react';

interface SafetyCrisisNoticeProps {
  className?: string;
  compact?: boolean;
}

export function SafetyCrisisNotice({ className = '', compact = false }: SafetyCrisisNoticeProps) {
  return (
    <div 
      className={`bg-rose-50/90 backdrop-blur-md border-2 border-rose-300/80 rounded-2xl p-5 shadow-md shadow-rose-100/50 text-rose-950 my-4 animate-fade-in ${className}`}
      id="safety-crisis-notice-container"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-sm">
          <HeartHandshake className="w-6 h-6" />
        </div>
        <div className="space-y-3 flex-1">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-700 bg-rose-200/70 border border-rose-300 px-2 py-0.5 rounded-md">
                Safety & Crisis Support
              </span>
            </div>
            <h4 className="text-base sm:text-lg font-bold text-rose-950 mt-1">
              Immediate Confidential Help & Crisis Resources
            </h4>
            <p className="text-xs sm:text-sm text-rose-800 leading-relaxed mt-1">
              Your safety and well-being are paramount. If you or someone you know is struggling, in distress, or having thoughts of self-harm or suicide, please connect with compassionate, free, 24/7 confidential support immediately:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <a 
              href="tel:988" 
              className="flex items-center gap-3 p-3 bg-white/90 border border-rose-200 rounded-xl hover:bg-rose-100/80 transition group cursor-pointer shadow-xs"
            >
              <PhoneCall className="w-4 h-4 text-rose-600 shrink-0 group-hover:scale-110 transition-transform" />
              <div>
                <div className="text-xs font-bold text-slate-900">988 Suicide & Crisis Lifeline</div>
                <div className="text-[11px] text-rose-700 font-medium">Call or Text 988 (24/7, Free, US/CA)</div>
              </div>
            </a>

            <a 
              href="sms:741741?body=HOME" 
              className="flex items-center gap-3 p-3 bg-white/90 border border-rose-200 rounded-xl hover:bg-rose-100/80 transition group cursor-pointer shadow-xs"
            >
              <MessageSquare className="w-4 h-4 text-rose-600 shrink-0 group-hover:scale-110 transition-transform" />
              <div>
                <div className="text-xs font-bold text-slate-900">Crisis Text Line</div>
                <div className="text-[11px] text-rose-700 font-medium">Text HOME to 741741</div>
              </div>
            </a>

            <a 
              href="https://findahelpline.com" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="flex items-center gap-3 p-3 bg-white/90 border border-rose-200 rounded-xl hover:bg-rose-100/80 transition group cursor-pointer shadow-xs"
            >
              <Globe className="w-4 h-4 text-rose-600 shrink-0 group-hover:scale-110 transition-transform" />
              <div>
                <div className="text-xs font-bold text-slate-900">International Helplines</div>
                <div className="text-[11px] text-rose-700 font-medium">findahelpline.com / 988lifeline.org</div>
              </div>
            </a>

            <div className="flex items-center gap-3 p-3 bg-white/90 border border-rose-200 rounded-xl shadow-xs">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-900">Medical Emergency</div>
                <div className="text-[11px] text-rose-700 font-medium">Call 911 or visit Emergency Room</div>
              </div>
            </div>
          </div>

          <p className="text-[11px] italic text-rose-700 pt-1">
            Note: This notice is non-blocking. You can continue or complete your assessment at any time.
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Helper function to determine if a question response triggers a safety crisis notice.
 * Returns true if the question is a safety item and the answered score/value is > 0.
 */
export function isSafetyItemTriggered(
  q: { id?: string; isSafetyItem?: boolean; options?: any[] },
  rawValue: any
): boolean {
  if (!rawValue && rawValue !== 0) return false;

  const isSafety = Boolean(
    q?.isSafetyItem ||
    q?.id === 'q9' || 
    q?.id === 'q11' ||
    q?.id === 'q24' ||
    q?.id === 'q52'
  );

  if (!isSafety) return false;

  // Check if rawValue is nonzero
  if (typeof rawValue === 'number') {
    return rawValue > 0;
  }

  const strVal = String(rawValue).trim();
  if (strVal === '0' || strVal === '' || strVal.toLowerCase() === 'false') {
    return false;
  }

  // Check numeric conversion
  const num = Number(strVal);
  if (!isNaN(num)) {
    return num > 0;
  }

  // If option value matches a known non-zero code/score
  if (q.options && Array.isArray(q.options)) {
    const matchedOpt = q.options.find(
      (o: any) => o.value === strVal || o.code === strVal || o.label === strVal
    );
    if (matchedOpt) {
      const optScore = Number(matchedOpt.score ?? matchedOpt.value ?? 1);
      return !isNaN(optScore) ? optScore > 0 : true;
    }
  }

  return true;
}
