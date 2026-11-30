import {BIG_DAY} from '../lib/time';
import React, {useEffect, useRef, useState} from 'react';
import {
  Check,
  Image as ImageIcon,
  Loader2,
  Mic,
  Square,
  Ticket,
  Trash2,
  Type,
  Upload,
  Video,
  X,
} from 'lucide-react';
import type {DoorContentType, DoorRecord} from '../types/calendar';
import {calendarService} from '../lib/calendarService';
import {
  compressPhotoFile,
  formatBytes,
  MAX_VIDEO_BYTES,
  MAX_VOICE_BYTES,
  validateAudioFile,
  validateVideoFile,
} from '../lib/mediaUtils';

interface DoorEditorModalProps {
  creatorId: string;
  calendarId: string;
  senderName: string;
  recipientName: string;
  door: DoorRecord;
  onDoorUpdated: (updated: DoorRecord) => void;
  onClose: () => void;
}

const CONTENT_TYPES: {id: DoorContentType; label: string; icon: React.ComponentType<{className?: string}>}[] = [
  {id: 'text', label: 'Message', icon: Type},
  {id: 'photo', label: 'Photo', icon: ImageIcon},
  {id: 'video', label: 'Video', icon: Video},
  {id: 'voice_note', label: 'Voice note', icon: Mic},
  {id: 'voucher', label: 'Voucher', icon: Ticket},
];

export const DoorEditorModal: React.FC<DoorEditorModalProps> = ({
  creatorId,
  calendarId,
  senderName,
  recipientName,
  door,
  onDoorUpdated,
  onClose,
}) => {
  const [contentType, setContentType] = useState<DoorContentType>(
    door.content_type === 'empty' ? 'text' : door.content_type
  );
  const [title, setTitle] = useState(door.title ?? '');
  const [textContent, setTextContent] = useState(door.text_content ?? '');
  const [voucherCode, setVoucherCode] = useState(door.voucher_code ?? '');
  const [mediaPath, setMediaPath] = useState<string | null>(door.media_path);
  const [mediaMime, setMediaMime] = useState<string | null>(door.media_mime);
  const [mediaSizeBytes, setMediaSizeBytes] = useState<number>(door.media_size_bytes || 0);
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState<string | null>(null);

  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [uploadProgressNote, setUploadProgressNote] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    let active = true;
    if (mediaPath) {
      calendarService.getCreatorSignedMediaUrl(mediaPath).then((url) => {
        if (active) setMediaPreviewUrl(url);
      });
    } else {
      setMediaPreviewUrl(null);
    }
    return () => {
      active = false;
    };
  }, [mediaPath]);

  // Cleanup recorder on unmount
  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const persistDoor = async (overrides?: {
    content_type?: DoorContentType;
    title?: string;
    text_content?: string;
    voucher_code?: string;
    media_path?: string | null;
    media_mime?: string | null;
    media_size_bytes?: number;
  }) => {
    const nextType = overrides?.content_type ?? contentType;
    const nextTitle = (overrides?.title ?? title).trim() || null;
    const nextText = (overrides?.text_content ?? textContent).trim() || null;
    const nextVoucher = (overrides?.voucher_code ?? voucherCode).trim() || null;
    const nextMediaPath = overrides?.media_path !== undefined ? overrides.media_path : mediaPath;
    const nextMediaMime = overrides?.media_mime !== undefined ? overrides.media_mime : mediaMime;
    const nextMediaSize =
      overrides?.media_size_bytes !== undefined ? overrides.media_size_bytes : mediaSizeBytes;

    // Only treat as filled if it has meaningful text/voucher or uploaded media
    const hasContent =
      (nextType === 'text' && Boolean(nextText || nextTitle)) ||
      (nextType === 'voucher' && Boolean(nextTitle || nextText)) ||
      ((nextType === 'photo' || nextType === 'video' || nextType === 'voice_note') &&
        Boolean(nextMediaPath));

    const effectiveType: DoorContentType = hasContent ? nextType : 'empty';

    setSaveStatus('saving');
    setErrorMessage(null);
    try {
      const updated = await calendarService.saveDoor(creatorId, calendarId, door.door_number, {
        content_type: effectiveType,
        title: nextTitle,
        text_content: nextText,
        voucher_code: nextType === 'voucher' ? nextVoucher : null,
        media_path: nextMediaPath,
        media_mime: nextMediaMime,
        media_size_bytes: nextMediaSize,
      });
      onDoorUpdated(updated);
      setSaveStatus('saved');
    } catch (err) {
      setSaveStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save changes.');
    }
  };

  // Debounced autosave when text inputs change
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void persistDoor();
    }, 650);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, textContent, voucherCode, contentType]);

  // Closing within the autosave delay must not lose typed text
  const handleClose = () => {
    const dirty =
      title.trim() !== (door.title ?? '') ||
      textContent.trim() !== (door.text_content ?? '') ||
      voucherCode.trim() !== (door.voucher_code ?? '');
    if (dirty) void persistDoor();
    onClose();
  };

  const handleSelectType = async (nextType: DoorContentType) => {
    if (nextType === contentType) return;
    // If switching away from a media type and media exists, warn or clear media cleanly
    const isMediaType = (t: DoorContentType) =>
      t === 'photo' || t === 'video' || t === 'voice_note';
    if (mediaPath && isMediaType(contentType) && nextType !== contentType) {
      if (!window.confirm('Changing the type will delete the file in this door. Continue?')) return;
      await calendarService.removeDoorMedia(mediaPath);
      setMediaPath(null);
      setMediaMime(null);
      setMediaSizeBytes(0);
      setMediaPreviewUrl(null);
    }
    setErrorMessage(null);
    setUploadProgressNote(null);
    setContentType(nextType);
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
    kind: 'photo' | 'video' | 'voice_note'
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    setUploadProgressNote(null);

    try {
      let blobToUpload: Blob = file;
      let mimeToUpload = file.type;
      let extension = file.name.split('.').pop()?.toLowerCase() || 'bin';

      if (kind === 'photo') {
        setUploadProgressNote('Compressing photo for fast loading…');
        const compressed = await compressPhotoFile(file);
        blobToUpload = compressed.blob;
        mimeToUpload = compressed.mimeType;
        extension = compressed.extension;
        setUploadProgressNote(
          `Compressed from ${formatBytes(compressed.originalBytes)} to ${formatBytes(compressed.compressedBytes)}. Uploading…`
        );
      } else if (kind === 'video') {
        validateVideoFile(file);
        setUploadProgressNote(`Uploading video (${formatBytes(file.size)})…`);
      } else {
        validateAudioFile(file);
        setUploadProgressNote(`Uploading voice note (${formatBytes(file.size)})…`);
      }

      const uploaded = await calendarService.uploadDoorMedia(
        creatorId,
        calendarId,
        door.door_number,
        blobToUpload,
        mimeToUpload,
        extension,
        mediaPath
      );

      setMediaPath(uploaded.mediaPath);
      setMediaMime(uploaded.mediaMime);
      setMediaSizeBytes(uploaded.mediaSizeBytes);

      await persistDoor({
        content_type: kind,
        media_path: uploaded.mediaPath,
        media_mime: uploaded.mediaMime,
        media_size_bytes: uploaded.mediaSizeBytes,
      });

      setUploadProgressNote(
        kind === 'photo'
          ? `Photo compressed & saved (${formatBytes(uploaded.mediaSizeBytes)}).`
          : `Saved (${formatBytes(uploaded.mediaSizeBytes)}).`
      );
    } catch (err) {
      setUploadProgressNote(null);
      setErrorMessage(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const startRecording = async () => {
    setErrorMessage(null);
    setUploadProgressNote(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMessage(
        'Voice recording is not supported in this browser. You can upload an audio file instead.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      // Prefer MP4: it plays on the widest range of phones
      const mimeType = MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, {mimeType})
        : new MediaRecorder(stream);

      recordedChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
        setIsRecording(false);

        // Strip codec suffixes, which the storage bucket's type list would reject
        const actualMime = (recorder.mimeType || 'audio/webm').split(';')[0];
        const blob = new Blob(recordedChunksRef.current, {type: actualMime});
        if (blob.size === 0) return;

        if (blob.size > MAX_VOICE_BYTES) {
          setErrorMessage(
            `Recording is ${formatBytes(blob.size)}, which exceeds the 5 MB voice note limit.`
          );
          return;
        }

        const ext = actualMime.includes('mp4') ? 'm4a' : actualMime.includes('ogg') ? 'ogg' : 'webm';
        setUploadProgressNote(`Saving voice note (${formatBytes(blob.size)})…`);
        try {
          const uploaded = await calendarService.uploadDoorMedia(
            creatorId,
            calendarId,
            door.door_number,
            blob,
            actualMime,
            ext,
            mediaPath
          );
          setMediaPath(uploaded.mediaPath);
          setMediaMime(uploaded.mediaMime);
          setMediaSizeBytes(uploaded.mediaSizeBytes);
          await persistDoor({
            content_type: 'voice_note',
            media_path: uploaded.mediaPath,
            media_mime: uploaded.mediaMime,
            media_size_bytes: uploaded.mediaSizeBytes,
          });
          setUploadProgressNote(`Voice note saved (${formatBytes(uploaded.mediaSizeBytes)}).`);
        } catch (err) {
          setUploadProgressNote(null);
          setErrorMessage(err instanceof Error ? err.message : 'Could not save recording.');
        }
      };

      recorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => {
          if (s + 1 >= 180) {
            recorder.stop();
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      setErrorMessage(
        'Microphone access was declined. You can still upload a pre-recorded voice note (up to 5 MB).'
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleClearDoor = async () => {
    setErrorMessage(null);
    setUploadProgressNote(null);
    if (mediaPath) {
      await calendarService.removeDoorMedia(mediaPath);
    }
    setTitle('');
    setTextContent('');
    setVoucherCode('');
    setMediaPath(null);
    setMediaMime(null);
    setMediaSizeBytes(0);
    setMediaPreviewUrl(null);
    await persistDoor({
      content_type: 'empty',
      title: '',
      text_content: '',
      voucher_code: '',
      media_path: null,
      media_mime: null,
      media_size_bytes: 0,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="door-editor-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl bg-[#FAF5EB] text-[#2B0B13] shadow-2xl border border-[#C89B3C]/40 max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Top bar */}
        <div className="px-6 py-4 bg-[#F3E8D6] border-b border-[#4A0E1B]/12 flex items-center justify-between gap-4">
          <div>
            <h2 id="door-editor-title" className="font-display text-xl font-semibold text-[#3C0B17]">
              Door {door.door_number} · {door.door_number === BIG_DAY ? 'Graduation day' : `${door.door_number} December`}
            </h2>
            <p className="text-xs text-[#4A0E1B]/70 mt-0.5 flex items-center gap-2">
              <span>For {recipientName}</span>
              <span aria-hidden="true">·</span>
              {saveStatus === 'saving' && (
                <span className="inline-flex items-center gap-1 text-[#4A0E1B]">
                  <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                  Saving…
                </span>
              )}
              {saveStatus === 'saved' && (
                <span className="inline-flex items-center gap-1 text-[#153827] font-medium">
                  <Check className="w-3 h-3" aria-hidden="true" />
                  Saved
                </span>
              )}
              {saveStatus === 'idle' && <span>Autosaves as you edit</span>}
              {saveStatus === 'error' && (
                <span className="text-[#9E1B24] font-medium">Save failed</span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close editor"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#4A0E1B]/70 hover:text-[#4A0E1B] hover:bg-[#4A0E1B]/8"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Gift type segmented control */}
          <div>
            <label className="block text-xs font-semibold text-[#4A0E1B]/80 mb-2">
              Choose what goes behind Door {door.door_number}
            </label>
            <div className="grid grid-cols-5 gap-1.5 p-1 bg-[#4A0E1B]/8 rounded-xl">
              {CONTENT_TYPES.map((item) => {
                const Icon = item.icon;
                const active = contentType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleSelectType(item.id)}
                    className={`min-h-[44px] px-1.5 py-2 rounded-lg text-[11px] sm:text-xs font-medium flex flex-col items-center justify-center gap-1 transition-colors ${
                      active
                        ? 'bg-[#4A0E1B] text-[#FAF5EB] shadow-sm'
                        : 'text-[#4A0E1B]/80 hover:text-[#4A0E1B] hover:bg-white/60'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate max-w-full">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl bg-[#9E1B24]/10 border border-[#9E1B24]/30 px-4 py-3 text-sm text-[#9E1B24]"
            >
              {errorMessage}
            </div>
          )}

          {uploadProgressNote && (
            <p className="text-xs font-medium text-[#153827] bg-[#153827]/10 rounded-xl px-3.5 py-2.5">
              {uploadProgressNote}
            </p>
          )}

          {/* Type-specific editor fields */}
          {contentType === 'text' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="door-title" className="block text-xs font-semibold text-[#4A0E1B] mb-1.5">
                  Heading (optional)
                </label>
                <input
                  id="door-title"
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. A little morning note"
                  className="w-full min-h-[44px] rounded-xl bg-white border border-[#4A0E1B]/20 px-3.5 py-2.5 text-sm text-[#2B0B13] placeholder:text-[#4A0E1B]/40"
                />
              </div>
              <div>
                <label htmlFor="door-message" className="block text-xs font-semibold text-[#4A0E1B] mb-1.5">
                  Your message
                </label>
                <textarea
                  id="door-message"
                  rows={5}
                  maxLength={4000}
                  value={textContent}
                  onChange={(e) => setTextContent(e.target.value)}
                  placeholder={`Write something warm for ${recipientName}…`}
                  className="w-full rounded-xl bg-white border border-[#4A0E1B]/20 px-3.5 py-3 text-sm text-[#2B0B13] placeholder:text-[#4A0E1B]/40 leading-relaxed"
                />
              </div>
            </div>
          )}

          {contentType === 'photo' && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#4A0E1B] mb-1.5">
                  Photo (automatically compressed to save space)
                </p>
                {mediaPreviewUrl ? (
                  <div className="rounded-2xl overflow-hidden border border-[#4A0E1B]/15 bg-white p-2 space-y-2">
                    <img
                      src={mediaPreviewUrl}
                      alt="Uploaded door preview"
                      referrerPolicy="no-referrer"
                      className="w-full max-h-60 object-contain rounded-xl bg-[#1E080E]"
                    />
                    <div className="flex items-center justify-between px-2 py-1 text-xs text-[#4A0E1B]/75">
                      <span className="tabular-nums">{formatBytes(mediaSizeBytes)}</span>
                      <label className="cursor-pointer font-semibold text-[#9E1B24] hover:underline">
                        Replace photo
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => void handleFileUpload(e, 'photo')}
                        />
                      </label>
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#4A0E1B]/25 bg-white/70 hover:bg-white p-8 cursor-pointer text-center transition-colors">
                    <Upload className="w-7 h-7 text-[#9E1B24] mb-2" aria-hidden="true" />
                    <span className="text-sm font-medium text-[#3C0B17]">
                      Choose a photo from your device
                    </span>
                    <span className="text-xs text-[#4A0E1B]/65 mt-1">
                      JPEG, PNG or WebP · Compressed automatically
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => void handleFileUpload(e, 'photo')}
                    />
                  </label>
                )}
              </div>

              <div>
                <label htmlFor="photo-caption" className="block text-xs font-semibold text-[#4A0E1B] mb-1.5">
                  Caption (optional)
                </label>
                <textarea
                  id="photo-caption"
                  rows={2}
                  maxLength={1000}
                  value={textContent}
                  onChange={(e) => setTextContent(e.target.value)}
                  placeholder="Add a memory or note beneath the photo…"
                  className="w-full rounded-xl bg-white border border-[#4A0E1B]/20 px-3.5 py-2.5 text-sm text-[#2B0B13]"
                />
              </div>
            </div>
          )}

          {contentType === 'video' && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#4A0E1B] mb-1.5">
                  Video clip (up to {formatBytes(MAX_VIDEO_BYTES)})
                </p>
                {mediaPreviewUrl ? (
                  <div className="rounded-2xl overflow-hidden border border-[#4A0E1B]/15 bg-white p-2 space-y-2">
                    <video
                      src={mediaPreviewUrl}
                      controls
                      playsInline
                      className="w-full max-h-60 rounded-xl bg-black"
                    />
                    <div className="flex items-center justify-between px-2 py-1 text-xs text-[#4A0E1B]/75">
                      <span className="tabular-nums">{formatBytes(mediaSizeBytes)}</span>
                      <label className="cursor-pointer font-semibold text-[#9E1B24] hover:underline">
                        Replace video
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime"
                          className="sr-only"
                          onChange={(e) => void handleFileUpload(e, 'video')}
                        />
                      </label>
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#4A0E1B]/25 bg-white/70 hover:bg-white p-8 cursor-pointer text-center transition-colors">
                    <Video className="w-7 h-7 text-[#9E1B24] mb-2" aria-hidden="true" />
                    <span className="text-sm font-medium text-[#3C0B17]">
                      Choose a short video
                    </span>
                    <span className="text-xs text-[#4A0E1B]/65 mt-1">
                      MP4, WebM or MOV · Maximum 25 MB
                    </span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      className="sr-only"
                      onChange={(e) => void handleFileUpload(e, 'video')}
                    />
                  </label>
                )}
              </div>

              <div>
                <label htmlFor="video-caption" className="block text-xs font-semibold text-[#4A0E1B] mb-1.5">
                  Note (optional)
                </label>
                <textarea
                  id="video-caption"
                  rows={2}
                  maxLength={1000}
                  value={textContent}
                  onChange={(e) => setTextContent(e.target.value)}
                  placeholder="Add a caption for this clip…"
                  className="w-full rounded-xl bg-white border border-[#4A0E1B]/20 px-3.5 py-2.5 text-sm text-[#2B0B13]"
                />
              </div>
            </div>
          )}

          {contentType === 'voice_note' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white border border-[#4A0E1B]/15 p-4 space-y-3">
                <p className="text-xs font-semibold text-[#4A0E1B]">
                  Voice note (maximum {formatBytes(MAX_VOICE_BYTES)})
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  {!isRecording ? (
                    <button
                      type="button"
                      onClick={() => void startRecording()}
                      className="min-h-[44px] px-4 rounded-xl bg-[#9E1B24] text-[#FAF5EB] text-xs font-semibold inline-flex items-center gap-2 hover:bg-[#82151D] transition-colors"
                    >
                      <Mic className="w-4 h-4" aria-hidden="true" />
                      Record voice note
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="min-h-[44px] px-4 rounded-xl bg-[#2B0B13] text-[#FAF5EB] text-xs font-semibold inline-flex items-center gap-2"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span className="tabular-nums">
                        Stop recording ({Math.floor(recordingSeconds / 60)}:
                        {String(recordingSeconds % 60).padStart(2, '0')})
                      </span>
                    </button>
                  )}

                  <label className="min-h-[44px] px-4 rounded-xl border border-[#4A0E1B]/25 text-xs font-medium text-[#4A0E1B] hover:bg-[#FAF5EB] inline-flex items-center gap-2 cursor-pointer">
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    Upload audio file
                    <input
                      type="file"
                      accept="audio/*"
                      className="sr-only"
                      onChange={(e) => void handleFileUpload(e, 'voice_note')}
                    />
                  </label>
                </div>

                {mediaPreviewUrl && (
                  <div className="pt-2 border-t border-[#4A0E1B]/10 space-y-1.5">
                    <audio src={mediaPreviewUrl} controls className="w-full" />
                    <p className="text-xs text-[#4A0E1B]/65 tabular-nums">
                      Saved file size: {formatBytes(mediaSizeBytes)}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="voice-title" className="block text-xs font-semibold text-[#4A0E1B] mb-1.5">
                  Title (optional)
                </label>
                <input
                  id="voice-title"
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`e.g. Good morning, ${recipientName}`}
                  className="w-full min-h-[44px] rounded-xl bg-white border border-[#4A0E1B]/20 px-3.5 py-2.5 text-sm text-[#2B0B13]"
                />
              </div>
            </div>
          )}

          {contentType === 'voucher' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="voucher-title" className="block text-xs font-semibold text-[#4A0E1B] mb-1.5">
                  Voucher title
                </label>
                <input
                  id="voucher-title"
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Breakfast in bed & hot chocolate"
                  className="w-full min-h-[44px] rounded-xl bg-white border border-[#4A0E1B]/20 px-3.5 py-2.5 text-sm text-[#2B0B13]"
                />
              </div>
              <div>
                <label htmlFor="voucher-details" className="block text-xs font-semibold text-[#4A0E1B] mb-1.5">
                  Details or promise
                </label>
                <textarea
                  id="voucher-details"
                  rows={3}
                  maxLength={1000}
                  value={textContent}
                  onChange={(e) => setTextContent(e.target.value)}
                  placeholder="Redeemable any weekend of your choice…"
                  className="w-full rounded-xl bg-white border border-[#4A0E1B]/20 px-3.5 py-2.5 text-sm text-[#2B0B13]"
                />
              </div>
              <div>
                <label htmlFor="voucher-code" className="block text-xs font-semibold text-[#4A0E1B] mb-1.5">
                  Keepsake code or note (optional)
                </label>
                <input
                  id="voucher-code"
                  type="text"
                  maxLength={80}
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value)}
                  placeholder="e.g. MISCHIEF-AND-CAKE"
                  className="w-full min-h-[44px] rounded-xl bg-white border border-[#4A0E1B]/20 px-3.5 py-2.5 text-sm font-mono text-[#2B0B13]"
                />
              </div>

              {/* Live keepsake preview */}
              <div className="rounded-2xl bg-gradient-to-br from-[#FFFDF8] to-[#F3E6CC] border border-[#C89B3C] p-2.5">
                <div className="rounded-xl border border-dashed border-[#9E1B24]/40 p-4 text-center space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-[#9E1B24]">
                    Voucher preview
                  </p>
                  <p className="font-display text-lg font-bold text-[#3C0B17]">
                    {title || 'Your voucher title'}
                  </p>
                  {textContent && (
                    <p className="text-xs text-[#2B0B13]/80">{textContent}</p>
                  )}
                  <p className="font-handwritten text-base text-[#9E1B24]">
                    Redeemable with {senderName}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 bg-[#F3E8D6]/80 border-t border-[#4A0E1B]/12 flex items-center justify-between gap-3 pb-safe">
          <button
            type="button"
            onClick={() => void handleClearDoor()}
            className="min-h-[44px] px-3.5 rounded-xl text-xs font-medium text-[#9E1B24] hover:bg-[#9E1B24]/10 inline-flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            Clear door
          </button>

          <button
            type="button"
            onClick={async () => {
              await persistDoor();
              onClose();
            }}
            className="min-h-[44px] px-6 rounded-xl bg-[#4A0E1B] text-[#FAF5EB] text-sm font-medium hover:bg-[#5E1424] transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
