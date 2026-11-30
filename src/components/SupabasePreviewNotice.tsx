import React, {useState} from 'react';
import {Info, X} from 'lucide-react';
import {isSupabaseConfigured} from '../lib/supabase';

export const SupabasePreviewNotice: React.FC = () => {
  const [showGuide, setShowGuide] = useState(false);

  if (isSupabaseConfigured) return null;

  return (
    <>
      <div className="bg-[#153827] text-[#FAF5EB] border-b border-[#E2BA64]/25 px-4 py-2 text-xs">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-[#F3E8D6]/90">
            <Info className="w-3.5 h-3.5 text-[#E2BA64] shrink-0" aria-hidden="true" />
            <span>
              Running in local browser preview — add your free Supabase keys in <code className="text-[#F4D78C]">.env</code> to sync online and share links across devices.
            </span>
          </p>
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="text-xs font-semibold text-[#F4D78C] underline underline-offset-4 hover:text-white whitespace-nowrap shrink-0"
          >
            Setup steps
          </button>
        </div>
      </div>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="supabase-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-[#FAF5EB] text-[#2B0B13] p-6 shadow-2xl border border-[#C89B3C]/35 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <h3 id="supabase-guide-title" className="font-display text-2xl font-semibold text-[#4A0E1B]">
                Connect your free Supabase project
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close setup steps"
                className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-lg text-[#4A0E1B]/70 hover:text-[#4A0E1B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ol className="mt-4 space-y-3 text-sm text-[#2B0B13]/90 leading-relaxed">
              <li>
                <strong className="font-semibold text-[#4A0E1B]">1. Create a free Supabase project</strong> at supabase.com and enable Email/Password authentication.
              </li>
              <li>
                <strong className="font-semibold text-[#4A0E1B]">2. Run the SQL migration</strong> in <code className="px-1.5 py-0.5 rounded bg-[#4A0E1B]/10 text-xs">supabase/migrations/001_initial_schema.sql</code> via the Supabase SQL Editor.
              </li>
              <li>
                <strong className="font-semibold text-[#4A0E1B]">3. Deploy the Edge Function</strong> <code className="px-1.5 py-0.5 rounded bg-[#4A0E1B]/10 text-xs">supabase/functions/recipient-calendar</code> with <code className="px-1.5 py-0.5 rounded bg-[#4A0E1B]/10 text-xs">--no-verify-jwt</code>.
              </li>
              <li>
                <strong className="font-semibold text-[#4A0E1B]">4. Copy your project URL and anon key</strong> into <code className="px-1.5 py-0.5 rounded bg-[#4A0E1B]/10 text-xs">.env</code> (see <code className="px-1.5 py-0.5 rounded bg-[#4A0E1B]/10 text-xs">.env.example</code>) and rebuild.
              </li>
            </ol>
            <p className="mt-4 text-xs text-[#4A0E1B]/70">
              Full beginner instructions for Supabase and Cloudflare Pages are in <code className="font-mono">README.md</code>.
            </p>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#4A0E1B] text-[#FAF5EB] text-sm font-medium hover:bg-[#5E1424] transition-colors"
            >
              Continue previewing
            </button>
          </div>
        </div>
      )}
    </>
  );
};
