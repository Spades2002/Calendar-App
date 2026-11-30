import React from 'react';
import {ArrowRight, Lock, Mail, Sparkles} from 'lucide-react';
import {FairyLights, HollySprig} from '../components/FestiveDecor';
import {PWAInstallButton} from '../components/PWAInstallControls';
import {SupabasePreviewNotice} from '../components/SupabasePreviewNotice';

interface LandingPageProps {
  isSignedIn: boolean;
  onStartCreator: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  isSignedIn,
  onStartCreator,
}) => {
  return (
    <div className="min-h-screen bg-[#FAF5EB] text-[#2B0B13] flex flex-col">
      <SupabasePreviewNotice />

      {/* Top Festive Burgundy Bar */}
      <div className="bg-[#420E1B] text-[#FAF5EB] relative overflow-hidden">
        <FairyLights />
        <header className="max-w-6xl mx-auto px-4 sm:px-6 pb-4 pt-1 flex items-center justify-between gap-8">
          <a
            href="/"
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#FAF5EB] whitespace-nowrap shrink-0"
          >
            Little Doors
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#F3E8D6]/85"
          >
            <a
              href="#how-it-works"
              className="hover:text-[#F4D78C] transition-colors whitespace-nowrap shrink-0"
            >
              How it works
            </a>
            <a
              href="#privacy"
              className="hover:text-[#F4D78C] transition-colors whitespace-nowrap shrink-0"
            >
              Privacy
            </a>
            <a
              href="#home-screen"
              className="hover:text-[#F4D78C] transition-colors whitespace-nowrap shrink-0"
            >
              Home screen
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <PWAInstallButton variant="dark" />
            <button
              type="button"
              onClick={onStartCreator}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-[#E5C16C] text-[#2B0B13] text-xs sm:text-sm font-semibold hover:bg-[#F1D384] transition-colors whitespace-nowrap shrink-0"
            >
              {isSignedIn ? 'My calendars' : 'Sign in'}
            </button>
          </div>
        </header>
      </div>

      {/* Hero Split */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-2 text-xs font-medium text-[#9E1B24]">
                <span>24 personalised doors</span>
                <span aria-hidden="true">·</span>
                <span>1 to 24 December 2026</span>
                <span aria-hidden="true">·</span>
                <span>Free to make</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold text-[#3C0B17] leading-[1.08] tracking-tight text-balance">
                A little door for every December morning
              </h1>

              <p className="text-base sm:text-lg text-[#4A0E1B]/85 leading-relaxed max-w-xl">
                Wrap twenty-four personal surprises — notes, photographs, short videos, voice notes and keepsake vouchers — behind festive doors for someone you love. Send one private link; they open it straight in their browser with no account or app store needed.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={onStartCreator}
                  className="min-h-[52px] px-7 py-3 rounded-xl bg-[#9E1B24] text-[#FAF5EB] text-base font-semibold hover:bg-[#82151D] transition-colors inline-flex items-center gap-2.5 shadow-[0_12px_28px_rgba(158,27,36,0.28)] whitespace-nowrap"
                >
                  <span>Create their calendar</span>
                  <ArrowRight className="w-4 h-4 text-[#F4D78C]" aria-hidden="true" />
                </button>
              </div>

              <p className="text-xs text-[#4A0E1B]/70">
                Doors unlock automatically at 00:00 each day in their local time zone, checked by the server.
              </p>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full rounded-3xl overflow-hidden border border-[#C89B3C]/45 bg-[#153827] shadow-xl min-h-[280px] sm:min-h-[360px]">
                <img
                  src="/src/assets/images/hero_advent_keepsake_1796047199880.jpg"
                  alt="A handmade cream cotton envelope with a crimson wax seal surrounded by holly, berries and warm fairy lights"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#24060E]/65 via-transparent to-transparent"
                />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 text-[#FAF5EB]">
                  <div>
                    <p className="font-handwritten text-2xl text-[#F4D78C]">
                      Someone has made something for you
                    </p>
                    <p className="text-xs text-[#FAF5EB]/85">
                      Sealed envelope arrival · 24 wrapped doors inside
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="border-t border-[#4A0E1B]/12 bg-[#F5ECDB]/65 py-12 sm:py-16"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3C0B17]">
                  How Little Doors works
                </h2>
                <p className="mt-1 text-sm text-[#4A0E1B]/75">
                  Thoughtful to fill, effortless for them to open.
                </p>
              </div>
              <HollySprig className="w-10 h-10 shrink-0 hidden sm:block" />
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="rounded-2xl bg-white/85 border border-[#4A0E1B]/10 p-6 space-y-2.5">
                <p className="font-display text-sm font-semibold text-[#9E1B24]">
                  01. Wrap twenty-four surprises
                </p>
                <h3 className="font-display text-xl font-semibold text-[#3C0B17]">
                  Messages, photos, clips &amp; vouchers
                </h3>
                <p className="text-sm text-[#4A0E1B]/80 leading-relaxed">
                  Fill doors at your own pace with automatic saving. Photos are compressed neatly, and you can even record voice notes right in your browser.
                </p>
              </div>

              <div className="rounded-2xl bg-white/85 border border-[#4A0E1B]/10 p-6 space-y-2.5">
                <p className="font-display text-sm font-semibold text-[#9E1B24]">
                  02. Send one private link
                </p>
                <h3 className="font-display text-xl font-semibold text-[#3C0B17]">
                  A sealed envelope in their browser
                </h3>
                <p className="text-sm text-[#4A0E1B]/80 leading-relaxed">
                  No passwords or app downloads for your recipient. They break the wax seal to see their name, your star signature, and all twenty-four wrapped doors.
                </p>
              </div>

              <div className="rounded-2xl bg-white/85 border border-[#4A0E1B]/10 p-6 space-y-2.5">
                <p className="font-display text-sm font-semibold text-[#9E1B24]">
                  03. Midnight in their time zone
                </p>
                <h3 className="font-display text-xl font-semibold text-[#3C0B17]">
                  No peeking ahead
                </h3>
                <p className="text-sm text-[#4A0E1B]/80 leading-relaxed">
                  Door N unlocks at 00:00 on N December 2026 in their local time zone using server time — and you can still edit future doors after sending.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy & Home Screen */}
        <section id="privacy" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="rounded-2xl bg-[#153827] text-[#FAF5EB] p-7 space-y-4 border border-[#E2BA64]/30">
              <div className="w-10 h-10 rounded-xl bg-[#FAF5EB]/10 flex items-center justify-center">
                <Lock className="w-5 h-5 text-[#E5C16C]" aria-hidden="true" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#FAF5EB]">
                Private by design
              </h2>
              <p className="text-sm text-[#F3E8D6]/85 leading-relaxed">
                Your photos, videos and voice notes live in a private storage bucket and are never publicly browsable. Only the recipient’s unguessable link can request short-lived media links from the server once a door’s date arrives.
              </p>
              <div className="pt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#F4D78C]">
                <span>Row Level Security</span>
                <span aria-hidden="true">·</span>
                <span>Server-checked locks</span>
                <span aria-hidden="true">·</span>
                <span>No tracking or ads</span>
              </div>
            </div>

            <div
              id="home-screen"
              className="rounded-2xl bg-[#420E1B] text-[#FAF5EB] p-7 space-y-4 border border-[#E2BA64]/30"
            >
              <div className="w-10 h-10 rounded-xl bg-[#FAF5EB]/10 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-[#E5C16C]" aria-hidden="true" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#FAF5EB]">
                Saves straight to their home screen
              </h2>
              <p className="text-sm text-[#F3E8D6]/85 leading-relaxed">
                Built as an installable web app for iPhone and Android. When they add their private calendar link to their home screen, it launches with its wrapped gift icon and reopens their calendar directly.
              </p>
              <div className="pt-1 flex items-center gap-2 text-xs text-[#F4D78C]">
                <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Works in Safari on iPhone and Chrome on Android</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#4A0E1B]/12 py-6 px-4 sm:px-6 text-xs text-[#4A0E1B]/70">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <span>Little Doors · Personalised Christmas Advent Calendars</span>
          <span>Made for 1–24 December 2026</span>
        </div>
      </footer>
    </div>
  );
};
