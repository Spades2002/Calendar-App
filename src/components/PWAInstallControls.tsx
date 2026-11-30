import React, {useState} from 'react';
import {Download, Share, Smartphone, WifiOff, X} from 'lucide-react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{variant?: 'light' | 'dark'}> = ({
  variant = 'light',
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  const buttonClasses =
    variant === 'dark'
      ? 'inline-flex items-center gap-2 rounded-lg border border-[#E2BA64]/45 bg-[#2A0810]/70 px-3.5 py-2 text-xs font-medium text-[#FAF5EB] hover:bg-[#3A0D18] transition-colors whitespace-nowrap shrink-0 min-h-[40px]'
      : 'inline-flex items-center gap-2 rounded-lg border border-[#4A0E1B]/20 bg-white/80 px-3.5 py-2 text-xs font-medium text-[#4A0E1B] hover:bg-white transition-colors whitespace-nowrap shrink-0 min-h-[40px]';

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={buttonClasses}>
        <Download className="w-3.5 h-3.5 text-[#C89B3C]" aria-hidden="true" />
        <span>Install app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={buttonClasses}
        >
          <Smartphone className="w-3.5 h-3.5 text-[#C89B3C]" aria-hidden="true" />
          <span>Add to home screen</span>
        </button>
        {showIOSGuide && (
          <IOSInstallModal onClose={() => setShowIOSGuide(false)} />
        )}
      </>
    );
  }

  return null;
};

const IOSInstallModal: React.FC<{onClose: () => void}> = ({onClose}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="ios-install-title"
    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4"
  >
    <div className="w-full max-w-sm rounded-2xl bg-[#FAF5EB] text-[#2B0B13] p-6 shadow-2xl border border-[#C89B3C]/30">
      <div className="flex items-start justify-between gap-4">
        <h3 id="ios-install-title" className="font-display text-xl font-semibold text-[#4A0E1B]">
          Add to your iPhone home screen
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close instructions"
          className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-lg text-[#4A0E1B]/70 hover:text-[#4A0E1B]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <p className="mt-2 text-sm text-[#4A0E1B]/80 leading-relaxed">
        Pin this calendar to your home screen so each December morning is just one tap away:
      </p>
      <ol className="mt-4 space-y-3 text-sm text-[#2B0B13]">
        <li className="flex items-start gap-3">
          <span className="w-6 h-6 rounded-full bg-[#4A0E1B] text-[#FAF5EB] text-xs font-semibold flex items-center justify-center shrink-0">
            1
          </span>
          <span>
            Tap the <strong className="font-semibold inline-flex items-center gap-1">Share <Share className="w-3.5 h-3.5 inline" /></strong> button in your Safari toolbar.
          </span>
        </li>
        <li className="flex items-start gap-3">
          <span className="w-6 h-6 rounded-full bg-[#4A0E1B] text-[#FAF5EB] text-xs font-semibold flex items-center justify-center shrink-0">
            2
          </span>
          <span>
            Scroll down and tap <strong className="font-semibold">Add to Home Screen</strong>.
          </span>
        </li>
        <li className="flex items-start gap-3">
          <span className="w-6 h-6 rounded-full bg-[#4A0E1B] text-[#FAF5EB] text-xs font-semibold flex items-center justify-center shrink-0">
            3
          </span>
          <span>
            Tap <strong className="font-semibold">Add</strong> — it will reopen your calendar directly.
          </span>
        </li>
      </ol>
      <button
        type="button"
        onClick={onClose}
        className="mt-6 w-full min-h-[44px] rounded-xl bg-[#4A0E1B] text-[#FAF5EB] text-sm font-medium hover:bg-[#5E1424] transition-colors"
      >
        Got it
      </button>
    </div>
  </div>
);

export const RecipientHomeScreenTip: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('littledoors_hide_a2hs_tip') === '1';
    } catch {
      return false;
    }
  });
  const [showDetails, setShowDetails] = useState(false);

  if (isInstalled || dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem('littledoors_hide_a2hs_tip', '1');
    } catch {
      // Ignore storage error
    }
  };

  return (
    <div className="rounded-2xl border border-[#E2BA64]/35 bg-[#2A0911]/85 px-4 py-3 text-[#FAF5EB] shadow-lg">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#153827] border border-[#E2BA64]/40 flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4 text-[#E2BA64]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#FAF5EB]">
              Keep this calendar on your home screen
            </p>
            <p className="text-xs text-[#F3E8D6]/75">
              {isInstallable
                ? 'Install for one-tap morning opening.'
                : isIOS
                  ? 'Tap Share, then Add to Home Screen in Safari.'
                  : 'Use your browser menu to add this link to your home screen.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="min-h-[40px] px-3 rounded-lg bg-[#E2BA64] text-[#2B0B13] text-xs font-semibold hover:bg-[#ECCB7B] transition-colors whitespace-nowrap"
            >
              Add now
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowDetails((v) => !v)}
              className="min-h-[40px] px-3 rounded-lg border border-[#E2BA64]/40 text-xs font-medium text-[#F4D78C] hover:bg-[#3B0E18] transition-colors whitespace-nowrap"
            >
              {showDetails ? 'Hide tip' : 'How to'}
            </button>
          )}
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss home screen tip"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#F3E8D6]/60 hover:text-[#FAF5EB]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showDetails && !isInstallable && (
        <div className="mt-3 pt-3 border-t border-[#E2BA64]/20 grid sm:grid-cols-2 gap-3 text-xs text-[#F3E8D6]/85 leading-relaxed">
          <div>
            <p className="font-semibold text-[#F4D78C]">On iPhone (Safari)</p>
            <p className="mt-0.5">
              Tap the <strong>Share</strong> icon at the bottom of Safari, scroll down and choose{' '}
              <strong>Add to Home Screen</strong>.
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#F4D78C]">On Android (Chrome)</p>
            <p className="mt-0.5">
              Tap the <strong>three-dot menu</strong> in Chrome and choose{' '}
              <strong>Add to Home screen</strong> or <strong>Install app</strong>.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-xs z-50 flex items-center gap-2.5 rounded-xl bg-[#9E1B24] border border-[#E2BA64]/40 px-4 py-2.5 text-xs font-medium text-[#FAF5EB] shadow-xl"
    >
      <WifiOff className="w-4 h-4 shrink-0 text-[#F4D78C]" aria-hidden="true" />
      <span>You appear to be offline. Reconnect to load new surprises.</span>
    </div>
  );
};
