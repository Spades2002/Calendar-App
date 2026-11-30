import {BIG_DAY} from '../lib/time';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ArrowLeft,
  Check,
  Edit2,
  Eye,
  Gift,
  HardDrive,
  Image as ImageIcon,
  Loader2,
  Mic,
  Send,
  Ticket,
  Type,
  Video,
} from 'lucide-react';
import type {
  AuthUser,
  CalendarRecord,
  DoorContentType,
  DoorRecord,
  RecipientDoor,
} from '../types/calendar';
import {calendarService} from '../lib/calendarService';
import {formatBytes, FREE_STORAGE_ALLOWANCE_BYTES} from '../lib/mediaUtils';
import {detectBrowserTimeZone} from '../lib/time';
import {FairyLights, GoldStar} from '../components/FestiveDecor';
import {DoorEditorModal} from '../components/DoorEditorModal';
import {SendCalendarModal} from '../components/SendCalendarModal';
import {SealedEnvelope} from '../components/SealedEnvelope';
import {CalendarBoard} from '../components/CalendarBoard';
import {SupabasePreviewNotice} from '../components/SupabasePreviewNotice';

interface EditorPageProps {
  user: AuthUser;
  calendarId: string;
  onBack: () => void;
}

function getDoorTypeMeta(type: DoorContentType) {
  switch (type) {
    case 'text':
      return {label: 'Message', icon: Type};
    case 'photo':
      return {label: 'Photo', icon: ImageIcon};
    case 'video':
      return {label: 'Video', icon: Video};
    case 'voice_note':
      return {label: 'Voice note', icon: Mic};
    case 'voucher':
      return {label: 'Voucher', icon: Ticket};
    default:
      return {label: 'Empty', icon: Gift};
  }
}

export const EditorPage: React.FC<EditorPageProps> = ({
  user,
  calendarId,
  onBack,
}) => {
  const [calendar, setCalendar] = useState<CalendarRecord | null>(null);
  const [doors, setDoors] = useState<DoorRecord[]>([]);
  const [totalAccountStorageBytes, setTotalAccountStorageBytes] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingDoorNumber, setEditingDoorNumber] = useState<number | null>(null);
  const [showSendModal, setShowSendModal] = useState(false);
  const [isSending, setIsSending] = useState(false);

  // Names edit inline state
  const [editingNames, setEditingNames] = useState(false);
  const [recipientDraft, setRecipientDraft] = useState('');
  const [senderDraft, setSenderDraft] = useState('');
  const [savingNames, setSavingNames] = useState(false);

  // Creator-only unlocked preview state
  const [previewMode, setPreviewMode] = useState<'none' | 'envelope' | 'board'>('none');
  const [previewDoors, setPreviewDoors] = useState<RecipientDoor[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await calendarService.getCalendarWithDoors(user.id, calendarId);
      setCalendar(data.calendar);
      setDoors(data.doors);
      setTotalAccountStorageBytes(data.totalAccountStorageBytes);
      setRecipientDraft(data.calendar.recipient_name);
      setSenderDraft(data.calendar.sender_name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load this calendar.');
    } finally {
      setLoading(false);
    }
  }, [user.id, calendarId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filledCount = useMemo(
    () => doors.filter((d) => d.content_type !== 'empty').length,
    [doors]
  );

  const calendarStorageBytes = useMemo(
    () => doors.reduce((sum, d) => sum + Number(d.media_size_bytes || 0), 0),
    [doors]
  );

  const handleDoorUpdated = (updated: DoorRecord) => {
    setDoors((prev) => {
      const oldDoor = prev.find((d) => d.door_number === updated.door_number);
      const diff = Number(updated.media_size_bytes || 0) - Number(oldDoor?.media_size_bytes || 0);
      setTotalAccountStorageBytes((s) => Math.max(0, s + diff));
      return prev.map((d) => (d.door_number === updated.door_number ? updated : d));
    });
  };

  const handleSaveNames = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!calendar || !recipientDraft.trim() || !senderDraft.trim()) return;
    setSavingNames(true);
    try {
      const updated = await calendarService.updateCalendarNames(
        user.id,
        calendar.id,
        recipientDraft,
        senderDraft
      );
      setCalendar(updated);
      setEditingNames(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update names.');
    } finally {
      setSavingNames(false);
    }
  };

  const handleConfirmSend = async () => {
    if (!calendar) return;
    setIsSending(true);
    try {
      const updated = await calendarService.markCalendarSent(user.id, calendar.id);
      setCalendar(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not activate share link.');
    } finally {
      setIsSending(false);
    }
  };

  const launchCreatorPreview = async (startView: 'envelope' | 'board' = 'board') => {
    setLoadingPreview(true);
    try {
      const resolvedDoors: RecipientDoor[] = await Promise.all(
        doors.map(async (door) => {
          const mediaUrl = door.media_path
            ? await calendarService.getCreatorSignedMediaUrl(door.media_path)
            : null;
          return {
            door_number: door.door_number,
            is_unlocked: true,
            unlock_at_utc: new Date().toISOString(),
            is_opened: false,
            opened_at: null,
            content_type: door.content_type,
            title: door.title,
            text_content: door.text_content,
            voucher_code: door.voucher_code,
            media_mime: door.media_mime,
            media_url: mediaUrl,
          };
        })
      );
      setPreviewDoors(resolvedDoors);
      setPreviewMode(startView);
    } catch {
      setError('Could not load preview media.');
    } finally {
      setLoadingPreview(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF5EB] flex items-center justify-center gap-2.5 text-sm text-[#4A0E1B]">
        <Loader2 className="w-5 h-5 animate-spin text-[#9E1B24]" aria-hidden="true" />
        <span>Opening calendar studio…</span>
      </div>
    );
  }

  if (!calendar) {
    return (
      <div className="min-h-screen bg-[#FAF5EB] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-base text-[#9E1B24] font-medium">
          {error || 'Calendar not found.'}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-5 rounded-xl bg-[#4A0E1B] text-[#FAF5EB] text-sm font-medium"
        >
          Back to your calendars
        </button>
      </div>
    );
  }

  if (previewMode === 'envelope') {
    return (
      <SealedEnvelope
        recipientName={calendar.recipient_name}
        isPreview
        onExitPreview={() => setPreviewMode('none')}
        onOpen={() => setPreviewMode('board')}
      />
    );
  }

  if (previewMode === 'board') {
    return (
      <CalendarBoard
        recipientName={calendar.recipient_name}
        senderName={calendar.sender_name}
        recipientTimezone={calendar.recipient_timezone || detectBrowserTimeZone()}
        serverNowIso={new Date().toISOString()}
        doors={previewDoors}
        isPreview
        onExitPreview={() => setPreviewMode('none')}
        onShowEnvelopePreview={() => setPreviewMode('envelope')}
        onOpenDoor={async (doorNumber) => {
          let openedDoor: RecipientDoor | null = null;
          setPreviewDoors((prev) =>
            prev.map((d) => {
              if (d.door_number === doorNumber) {
                openedDoor = {...d, is_opened: true, opened_at: new Date().toISOString()};
                return openedDoor;
              }
              return d;
            })
          );
          return openedDoor;
        }}
      />
    );
  }

  const editingDoor =
    editingDoorNumber !== null
      ? doors.find((d) => d.door_number === editingDoorNumber) ?? null
      : null;

  const storagePercent = Math.min(
    100,
    Math.round((totalAccountStorageBytes / FREE_STORAGE_ALLOWANCE_BYTES) * 100)
  );

  return (
    <div className="min-h-screen bg-[#FAF5EB] text-[#2B0B13] flex flex-col pb-14">
      <SupabasePreviewNotice />

      {/* Top Burgundy Bar */}
      <div className="bg-[#420E1B] text-[#FAF5EB]">
        <FairyLights />
        <header className="max-w-6xl mx-auto px-4 sm:px-6 pb-4 pt-1 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] inline-flex items-center gap-2 text-sm text-[#F3E8D6] hover:text-white transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>All calendars</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void launchCreatorPreview('board')}
              disabled={loadingPreview}
              className="min-h-[42px] px-4 rounded-xl border border-[#E2BA64]/45 text-xs sm:text-sm font-medium text-[#FAF5EB] hover:bg-[#5A1425] transition-colors inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
            >
              {loadingPreview ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4 text-[#E5C16C]" aria-hidden="true" />
              )}
              <span>Preview</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSendModal(true)}
              className="min-h-[42px] px-4 sm:px-5 rounded-xl bg-[#E5C16C] text-[#2B0B13] text-xs sm:text-sm font-semibold hover:bg-[#F1D384] transition-colors inline-flex items-center gap-2 whitespace-nowrap shadow-sm"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{calendar.is_sent ? 'Share link' : 'Send'}</span>
            </button>
          </div>
        </header>
      </div>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#9E1B24]/10 border border-[#9E1B24]/30 px-4 py-3 text-sm text-[#9E1B24]"
          >
            {error}
          </div>
        )}

        {/* Calendar Title & Progress / Storage Summary */}
        <section className="rounded-3xl bg-white border border-[#4A0E1B]/12 p-5 sm:p-7 shadow-sm space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              {!editingNames ? (
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3C0B17]">
                    For {calendar.recipient_name}
                  </h1>
                  <button
                    type="button"
                    onClick={() => setEditingNames(true)}
                    className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-[#4A0E1B]/75 hover:text-[#4A0E1B] hover:bg-[#FAF5EB] inline-flex items-center gap-1"
                  >
                    <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit names</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSaveNames} className="flex flex-wrap items-end gap-3">
                  <div>
                    <label htmlFor="edit-recipient" className="block text-[11px] font-semibold text-[#4A0E1B] mb-1">
                      Recipient
                    </label>
                    <input
                      id="edit-recipient"
                      type="text"
                      required
                      maxLength={80}
                      value={recipientDraft}
                      onChange={(e) => setRecipientDraft(e.target.value)}
                      className="min-h-[40px] rounded-lg border border-[#4A0E1B]/25 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-sender" className="block text-[11px] font-semibold text-[#4A0E1B] mb-1">
                      Sender
                    </label>
                    <input
                      id="edit-sender"
                      type="text"
                      required
                      maxLength={80}
                      value={senderDraft}
                      onChange={(e) => setSenderDraft(e.target.value)}
                      className="min-h-[40px] rounded-lg border border-[#4A0E1B]/25 px-3 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingNames}
                    className="min-h-[40px] px-4 rounded-lg bg-[#4A0E1B] text-[#FAF5EB] text-xs font-semibold"
                  >
                    {savingNames ? 'Saving…' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNames(false);
                      setRecipientDraft(calendar.recipient_name);
                      setSenderDraft(calendar.sender_name);
                    }}
                    className="min-h-[40px] px-3 text-xs text-[#4A0E1B]/70"
                  >
                    Cancel
                  </button>
                </form>
              )}

              <p className="text-xs text-[#4A0E1B]/75 mt-1 flex flex-wrap items-center gap-2">
                <span>Made by {calendar.sender_name}</span>
                <span aria-hidden="true">·</span>
                <span>{calendar.is_sent ? 'Link active (still editable)' : 'Draft'}</span>
                <span aria-hidden="true">·</span>
                <span>Changes autosave</span>
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#4A0E1B]/10">
            {/* 31-Door Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-[#3C0B17]">
                <span>Calendar progress</span>
                <span className="tabular-nums font-semibold">
                  {filledCount} of 31 doors filled
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#4A0E1B]/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#153827] transition-all duration-300"
                  style={{width: `${(filledCount / 31) * 100}%`}}
                />
              </div>
            </div>

            {/* Free Storage Usage Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-[#3C0B17]">
                <span className="inline-flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-[#9E1B24]" aria-hidden="true" />
                  <span>Storage used</span>
                </span>
                <span className="tabular-nums text-[#4A0E1B]/80">
                  {formatBytes(totalAccountStorageBytes)} of 1 GB ({formatBytes(calendarStorageBytes)} here)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#4A0E1B]/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#C89B3C] transition-all duration-300"
                  style={{width: `${Math.max(totalAccountStorageBytes > 0 ? 2 : 0, storagePercent)}%`}}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 31 Doors Editor Grid */}
        <section aria-label="Edit 31 doors" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A0E1B]/75">
            <span>Tap any door to add or edit a message, photo, video, voice note or voucher.</span>
            <span>Photos compressed · Videos max 25 MB · Voice notes max 5 MB</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {doors.map((door) => {
              const meta = getDoorTypeMeta(door.content_type);
              const Icon = meta.icon;
              const isFilled = door.content_type !== 'empty';
              const isBigDay = door.door_number === BIG_DAY;

              return (
                <button
                  key={door.door_number}
                  type="button"
                  onClick={() => setEditingDoorNumber(door.door_number)}
                  className={`group relative rounded-2xl p-4 text-left min-h-[132px] flex flex-col justify-between transition-all hover:-translate-y-0.5 ${
                    isBigDay
                      ? 'col-span-2 sm:col-span-2 bg-gradient-to-br from-[#F2D27B] to-[#CFA03B] text-[#2B0B13] border-2 border-[#B38321] shadow-md'
                      : isFilled
                        ? 'bg-white border border-[#153827]/25 shadow-sm hover:border-[#153827]/50'
                        : 'bg-[#F5ECDB]/75 border border-dashed border-[#4A0E1B]/25 hover:bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {isBigDay && <GoldStar className="w-4 h-4 shrink-0" />}
                      <span
                        className={`font-display text-2xl font-bold tabular-nums leading-none ${
                          isBigDay ? 'text-[#3C0B17]' : 'text-[#4A0E1B]'
                        }`}
                      >
                        {door.door_number}
                      </span>
                    </div>

                    {isFilled ? (
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center ${
                          isBigDay
                            ? 'bg-[#4A0E1B] text-[#FAF5EB]'
                            : 'bg-[#153827] text-[#FAF5EB]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-[#4A0E1B]/55">
                        Empty
                      </span>
                    )}
                  </div>

                  <div className="pt-3 space-y-1">
                    <div
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        isBigDay
                          ? 'text-[#3C0B17]'
                          : isFilled
                            ? 'text-[#153827]'
                            : 'text-[#4A0E1B]/65'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{isBigDay ? 'Graduation day' : meta.label}</span>
                    </div>

                    {(door.title || door.text_content) && (
                      <p className="text-xs text-[#2B0B13]/75 truncate">
                        {door.title || door.text_content}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {editingDoor && (
        <DoorEditorModal
          creatorId={user.id}
          calendarId={calendar.id}
          senderName={calendar.sender_name}
          recipientName={calendar.recipient_name}
          door={editingDoor}
          onDoorUpdated={handleDoorUpdated}
          onClose={() => setEditingDoorNumber(null)}
        />
      )}

      {showSendModal && (
        <SendCalendarModal
          calendar={calendar}
          filledCount={filledCount}
          isSending={isSending}
          onConfirmSend={handleConfirmSend}
          onClose={() => setShowSendModal(false)}
        />
      )}
    </div>
  );
};
