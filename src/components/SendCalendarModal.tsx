import React, {useState} from 'react';
import {Check, Copy, Share2, Sparkles, X} from 'lucide-react';
import type {CalendarRecord} from '../types/calendar';

interface SendCalendarModalProps {
  calendar: CalendarRecord;
  filledCount: number;
  isSending: boolean;
  onConfirmSend: () => Promise<void>;
  onClose: () => void;
}

export const SendCalendarModal: React.FC<SendCalendarModalProps> = ({
  calendar,
  filledCount,
  isSending,
  onConfirmSend,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const shareUrl = `${window.location.origin}/c/${calendar.share_token}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setShareNote(null);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setShareNote('Please select and copy the link manually.');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `A Little Doors calendar for ${calendar.recipient_name}`,
          text: `${calendar.sender_name} has made a personalised calendar of little doors for ${calendar.recipient_name}.`,
          url: shareUrl,
        });
      } catch {
        // User cancelled share sheet
      }
    } else {
      await handleCopy();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#FAF5EB] text-[#2B0B13] shadow-2xl border border-[#C89B3C]/45 p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="send-modal-title" className="font-display text-2xl font-semibold text-[#3C0B17]">
              {calendar.is_sent
                ? `Private link for ${calendar.recipient_name}`
                : `Send to ${calendar.recipient_name}`}
            </h2>
            <p className="text-xs text-[#4A0E1B]/75 mt-1 tabular-nums">
              {filledCount} of 31 doors filled · You can keep editing doors after sending
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-xl text-[#4A0E1B]/70 hover:text-[#4A0E1B]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!calendar.is_sent ? (
          <div className="space-y-4">
            <p className="text-sm text-[#2B0B13]/85 leading-relaxed">
              This will activate a private, unguessable link for {calendar.recipient_name}. She will not need an account or app store download — her sealed envelope opens straight in the browser, and each door unlocks at midnight in her local time zone.
            </p>
            {filledCount < 31 && (
              <p className="text-xs text-[#4A0E1B]/80 bg-[#F3E8D6] rounded-xl px-3.5 py-2.5 border border-[#C89B3C]/30">
                Any empty unlocked doors will say a surprise is on its way until you fill them.
              </p>
            )}
            <button
              type="button"
              onClick={() => void onConfirmSend()}
              disabled={isSending}
              className="w-full min-h-[48px] rounded-xl bg-[#9E1B24] text-[#FAF5EB] text-sm font-semibold hover:bg-[#82151D] transition-colors inline-flex items-center justify-center gap-2 shadow-md disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4 text-[#F4D78C]" aria-hidden="true" />
              <span>{isSending ? 'Creating private link…' : 'Create private link'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-white border border-[#4A0E1B]/15 p-3">
              <label htmlFor="private-share-link" className="block text-[11px] font-semibold text-[#4A0E1B]/70 mb-1">
                Private calendar link
              </label>
              <input
                id="private-share-link"
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="w-full text-xs font-mono text-[#2B0B13] bg-transparent outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="min-h-[46px] rounded-xl bg-[#4A0E1B] text-[#FAF5EB] text-sm font-medium hover:bg-[#5E1424] transition-colors inline-flex items-center justify-center gap-2"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#E5C16C]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Copy link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="min-h-[46px] rounded-xl bg-[#153827] text-[#FAF5EB] text-sm font-medium hover:bg-[#1D4B35] transition-colors inline-flex items-center justify-center gap-2"
              >
                <Share2 className="w-4 h-4 text-[#E5C16C]" aria-hidden="true" />
                <span>Share</span>
              </button>
            </div>

            {shareNote && <p className="text-xs text-[#9E1B24]">{shareNote}</p>}

            <p className="text-xs text-[#4A0E1B]/75 leading-relaxed">
              Tip: You can return to the editor at any time to fill or update remaining doors — changes appear automatically when {calendar.recipient_name} opens her calendar.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
