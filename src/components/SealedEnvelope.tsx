import React, {useState} from 'react';
import {motion, useReducedMotion} from 'motion/react';
import {FairyLights, HollySprig, Snowfall, WaxSeal} from './FestiveDecor';

interface SealedEnvelopeProps {
  recipientName: string;
  onOpen: () => Promise<void> | void;
  isPreview?: boolean;
  onExitPreview?: () => void;
}

export const SealedEnvelope: React.FC<SealedEnvelopeProps> = ({
  recipientName,
  onOpen,
  isPreview = false,
  onExitPreview,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [opening, setOpening] = useState(false);

  const handleBreakSeal = async () => {
    if (opening) return;
    setOpening(true);
    if (!prefersReducedMotion) {
      await new Promise((r) => setTimeout(r, 520));
    }
    await onOpen();
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#2B0811] via-[#420E1B] to-[#141233] text-[#FAF5EB] flex flex-col overflow-hidden">
      <FairyLights className="relative z-20" />
      <Snowfall />

      {isPreview && (
        <div className="relative z-30 bg-[#153827]/90 border-b border-[#E2BA64]/30 px-4 py-2.5">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
            <p className="text-xs sm:text-sm text-[#FAF5EB]">
              Creator preview · Sealed envelope view
            </p>
            {onExitPreview && (
              <button
                type="button"
                onClick={onExitPreview}
                className="min-h-[40px] px-3.5 rounded-lg bg-[#E2BA64] text-[#2B0B13] text-xs font-semibold hover:bg-[#EDD086] transition-colors whitespace-nowrap"
              >
                Back to editor
              </button>
            )}
          </div>
        </div>
      )}

      <main className="relative z-20 flex-1 flex items-center justify-center px-4 py-10">
        <motion.div
          initial={prefersReducedMotion ? false : {opacity: 0, y: 18}}
          animate={
            opening
              ? prefersReducedMotion
                ? {opacity: 0}
                : {opacity: 0, scale: 1.04, y: -16}
              : {opacity: 1, scale: 1, y: 0}
          }
          transition={{duration: prefersReducedMotion ? 0.15 : 0.45, ease: [0.16, 1, 0.3, 1]}}
          className="w-full max-w-md"
        >
          <div className="relative rounded-3xl bg-[#FAF5EB] text-[#2B0B13] shadow-[0_28px_70px_rgba(0,0,0,0.45)] border border-[#E2BA64]/50 overflow-hidden paper-texture">
            {/* Envelope top flap illusion */}
            <div className="relative pt-10 pb-8 px-6 sm:px-9 text-center border-b border-[#4A0E1B]/12 bg-gradient-to-b from-[#F5ECDB] to-[#FAF5EB]">
              <HollySprig className="w-12 h-12 mx-auto mb-3" />
              <p className="font-handwritten text-2xl sm:text-3xl text-[#9E1B24]">
                For {recipientName}
              </p>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#3C0B17] leading-snug text-balance">
                Someone has made something for you
              </h1>
            </div>

            {/* Wax seal interactive trigger */}
            <div className="px-6 sm:px-9 py-8 flex flex-col items-center text-center bg-[#FAF5EB]">
              <p className="text-sm text-[#4A0E1B]/75 max-w-xs leading-relaxed">
                Thirty-one enchanted doors, sealed until their day arrives.
              </p>

              <motion.button
                type="button"
                onClick={handleBreakSeal}
                disabled={opening}
                whileTap={prefersReducedMotion ? undefined : {scale: 0.94}}
                whileHover={prefersReducedMotion ? undefined : {scale: 1.04}}
                aria-label={`Open envelope for ${recipientName}`}
                className="mt-6 group relative flex flex-col items-center focus-visible:outline-none"
              >
                <div className="rounded-full p-1 transition-shadow group-hover:drop-shadow-[0_10px_22px_rgba(158,27,36,0.35)]">
                  <WaxSeal className="w-24 h-24 sm:w-28 sm:h-28" />
                </div>
                <span className="mt-3 inline-flex items-center justify-center min-h-[44px] px-7 rounded-xl bg-[#4A0E1B] text-[#FAF5EB] text-sm font-medium tracking-wide shadow-md group-hover:bg-[#611425] transition-colors whitespace-nowrap">
                  {opening ? 'Opening…' : 'Open your calendar'}
                </span>
              </motion.button>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
};
