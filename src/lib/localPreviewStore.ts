import type {
  AuthUser,
  CalendarRecord,
  CalendarWithSummary,
  DoorContentType,
  DoorRecord,
  RecipientCalendarResponse,
} from '../types/calendar';
import {detectBrowserTimeZone, getUnlockUtcMs} from './time';

/**
 * Local Browser Preview Store
 * Active ONLY when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not yet configured,
 * allowing full end-to-end testing of the UI in preview without crashing.
 */

const SESSION_KEY = 'littledoors_preview_user';
const CALENDARS_KEY = 'littledoors_preview_calendars';
const DOORS_KEY = 'littledoors_preview_doors';
const DB_NAME = 'littledoors_preview_media';
const STORE_NAME = 'blobs';

function randomToken(bytes = 24): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function putBlob(path: string, blob: Blob): Promise<void> {
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, path);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getBlobUrl(path: string): Promise<string | null> {
  const db = await openMediaDb();
  const blob = await new Promise<Blob | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(path);
    req.onsuccess = () => resolve(req.result as Blob | undefined);
    req.onerror = () => reject(req.error);
  });
  return blob ? URL.createObjectURL(blob) : null;
}

async function deleteBlob(path: string): Promise<void> {
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(path);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export const localPreviewStore = {
  getSession(): AuthUser | null {
    return readJson<AuthUser | null>(SESSION_KEY, null);
  },

  signIn(email: string): AuthUser {
    const cleanEmail = email.trim().toLowerCase();
    const user: AuthUser = {
      id: `preview-${btoa(cleanEmail).replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)}`,
      email: cleanEmail,
    };
    writeJson(SESSION_KEY, user);
    return user;
  },

  signOut(): void {
    localStorage.removeItem(SESSION_KEY);
  },

  listCalendars(creatorId: string): CalendarWithSummary[] {
    const calendars = readJson<CalendarRecord[]>(CALENDARS_KEY, []).filter(
      (c) => c.creator_id === creatorId
    );
    const doors = readJson<DoorRecord[]>(DOORS_KEY, []);
    return calendars
      .map((cal) => {
        const calDoors = doors.filter((d) => d.calendar_id === cal.id);
        const filled_count = calDoors.filter((d) => d.content_type !== 'empty').length;
        const storage_bytes = calDoors.reduce((acc, d) => acc + (d.media_size_bytes || 0), 0);
        return {...cal, filled_count, storage_bytes};
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  createCalendar(
    creatorId: string,
    recipientName: string,
    senderName: string
  ): CalendarRecord {
    const now = new Date().toISOString();
    const cal: CalendarRecord = {
      id: crypto.randomUUID(),
      creator_id: creatorId,
      recipient_name: recipientName.trim(),
      sender_name: senderName.trim(),
      share_token: randomToken(24),
      is_sent: false,
      sent_at: null,
      recipient_timezone: null,
      envelope_opened_at: null,
      created_at: now,
      updated_at: now,
    };
    const calendars = readJson<CalendarRecord[]>(CALENDARS_KEY, []);
    calendars.push(cal);
    writeJson(CALENDARS_KEY, calendars);

    const doors = readJson<DoorRecord[]>(DOORS_KEY, []);
    for (let i = 1; i <= 31; i++) {
      doors.push({
        id: crypto.randomUUID(),
        calendar_id: cal.id,
        door_number: i,
        content_type: 'empty',
        title: null,
        text_content: null,
        voucher_code: null,
        media_path: null,
        media_mime: null,
        media_size_bytes: 0,
        opened_at: null,
        created_at: now,
        updated_at: now,
      });
    }
    writeJson(DOORS_KEY, doors);
    return cal;
  },

  getCalendarWithDoors(
    creatorId: string,
    calendarId: string
  ): {calendar: CalendarRecord; doors: DoorRecord[]} | null {
    const cal = readJson<CalendarRecord[]>(CALENDARS_KEY, []).find(
      (c) => c.id === calendarId && c.creator_id === creatorId
    );
    if (!cal) return null;
    const doors = readJson<DoorRecord[]>(DOORS_KEY, [])
      .filter((d) => d.calendar_id === calendarId)
      .sort((a, b) => a.door_number - b.door_number);
    return {calendar: cal, doors};
  },

  updateCalendarNames(
    creatorId: string,
    calendarId: string,
    recipientName: string,
    senderName: string
  ): CalendarRecord {
    const calendars = readJson<CalendarRecord[]>(CALENDARS_KEY, []);
    const idx = calendars.findIndex(
      (c) => c.id === calendarId && c.creator_id === creatorId
    );
    if (idx === -1) throw new Error('Calendar not found.');
    calendars[idx] = {
      ...calendars[idx],
      recipient_name: recipientName.trim(),
      sender_name: senderName.trim(),
      updated_at: new Date().toISOString(),
    };
    writeJson(CALENDARS_KEY, calendars);
    return calendars[idx];
  },

  markCalendarSent(creatorId: string, calendarId: string): CalendarRecord {
    const calendars = readJson<CalendarRecord[]>(CALENDARS_KEY, []);
    const idx = calendars.findIndex(
      (c) => c.id === calendarId && c.creator_id === creatorId
    );
    if (idx === -1) throw new Error('Calendar not found.');
    const now = new Date().toISOString();
    calendars[idx] = {
      ...calendars[idx],
      is_sent: true,
      sent_at: calendars[idx].sent_at ?? now,
      updated_at: now,
    };
    writeJson(CALENDARS_KEY, calendars);
    return calendars[idx];
  },

  async deleteCalendar(creatorId: string, calendarId: string): Promise<void> {
    const calendars = readJson<CalendarRecord[]>(CALENDARS_KEY, []).filter(
      (c) => !(c.id === calendarId && c.creator_id === creatorId)
    );
    writeJson(CALENDARS_KEY, calendars);
    const allDoors = readJson<DoorRecord[]>(DOORS_KEY, []);
    const toRemove = allDoors.filter((d) => d.calendar_id === calendarId);
    for (const d of toRemove) {
      if (d.media_path) await deleteBlob(d.media_path);
    }
    writeJson(
      DOORS_KEY,
      allDoors.filter((d) => d.calendar_id !== calendarId)
    );
  },

  async saveDoor(
    creatorId: string,
    calendarId: string,
    doorNumber: number,
    patch: {
      content_type: DoorContentType;
      title?: string | null;
      text_content?: string | null;
      voucher_code?: string | null;
      media_path?: string | null;
      media_mime?: string | null;
      media_size_bytes?: number;
    }
  ): Promise<DoorRecord> {
    const cal = readJson<CalendarRecord[]>(CALENDARS_KEY, []).find(
      (c) => c.id === calendarId && c.creator_id === creatorId
    );
    if (!cal) throw new Error('Calendar not found.');
    const doors = readJson<DoorRecord[]>(DOORS_KEY, []);
    const idx = doors.findIndex(
      (d) => d.calendar_id === calendarId && d.door_number === doorNumber
    );
    if (idx === -1) throw new Error('Door not found.');
    doors[idx] = {
      ...doors[idx],
      ...patch,
      updated_at: new Date().toISOString(),
    };
    writeJson(DOORS_KEY, doors);
    return doors[idx];
  },

  async uploadMedia(path: string, blob: Blob): Promise<void> {
    await putBlob(path, blob);
  },

  async removeMedia(path: string): Promise<void> {
    await deleteBlob(path);
  },

  async getSignedMediaUrl(path: string): Promise<string | null> {
    return getBlobUrl(path);
  },

  async fetchRecipientCalendar(
    token: string,
    timezone?: string
  ): Promise<RecipientCalendarResponse> {
    const calendars = readJson<CalendarRecord[]>(CALENDARS_KEY, []);
    const calIdx = calendars.findIndex(
      (c) => c.share_token === token && c.is_sent
    );
    if (calIdx === -1) {
      throw new Error('We could not find a calendar at this link.');
    }

    const cal = calendars[calIdx];
    if (!cal.recipient_timezone) {
      cal.recipient_timezone = timezone || detectBrowserTimeZone();
      calendars[calIdx] = cal;
      writeJson(CALENDARS_KEY, calendars);
    }

    const tz = cal.recipient_timezone;
    const serverNowMs = Date.now();
    const doors = readJson<DoorRecord[]>(DOORS_KEY, [])
      .filter((d) => d.calendar_id === cal.id)
      .sort((a, b) => a.door_number - b.door_number);

    const mapped = await Promise.all(
      doors.map(async (door) => {
        const unlockAtMs = getUnlockUtcMs(door.door_number, tz);
        const isUnlocked = serverNowMs >= unlockAtMs;
        if (!isUnlocked) {
          return {
            door_number: door.door_number,
            is_unlocked: false,
            unlock_at_utc: new Date(unlockAtMs).toISOString(),
            is_opened: false,
            opened_at: null,
          };
        }
        const mediaUrl = door.media_path ? await getBlobUrl(door.media_path) : null;
        return {
          door_number: door.door_number,
          is_unlocked: true,
          unlock_at_utc: new Date(unlockAtMs).toISOString(),
          is_opened: Boolean(door.opened_at),
          opened_at: door.opened_at,
          content_type: door.content_type,
          title: door.title,
          text_content: door.text_content,
          voucher_code: door.voucher_code,
          media_mime: door.media_mime,
          media_url: mediaUrl,
        };
      })
    );

    return {
      server_now_iso: new Date(serverNowMs).toISOString(),
      calendar: {
        recipient_name: cal.recipient_name,
        sender_name: cal.sender_name,
        recipient_timezone: tz,
        envelope_opened: Boolean(cal.envelope_opened_at),
      },
      doors: mapped,
    };
  },

  openEnvelope(token: string, timezone?: string): void {
    const calendars = readJson<CalendarRecord[]>(CALENDARS_KEY, []);
    const idx = calendars.findIndex((c) => c.share_token === token && c.is_sent);
    if (idx === -1) return;
    if (!calendars[idx].recipient_timezone) {
      calendars[idx].recipient_timezone = timezone || detectBrowserTimeZone();
    }
    if (!calendars[idx].envelope_opened_at) {
      calendars[idx].envelope_opened_at = new Date().toISOString();
    }
    writeJson(CALENDARS_KEY, calendars);
  },

  async openRecipientDoor(token: string, doorNumber: number) {
    const calendars = readJson<CalendarRecord[]>(CALENDARS_KEY, []);
    const cal = calendars.find((c) => c.share_token === token && c.is_sent);
    if (!cal) throw new Error('Calendar not found.');
    const tz = cal.recipient_timezone || detectBrowserTimeZone();
    const unlockAtMs = getUnlockUtcMs(doorNumber, tz);
    if (Date.now() < unlockAtMs) {
      throw new Error(`Door ${doorNumber} unlocks at 00:00 on ${doorNumber} December 2026.`);
    }
    const doors = readJson<DoorRecord[]>(DOORS_KEY, []);
    const idx = doors.findIndex(
      (d) => d.calendar_id === cal.id && d.door_number === doorNumber
    );
    if (idx === -1) throw new Error('Door not found.');
    if (!doors[idx].opened_at) {
      doors[idx].opened_at = new Date().toISOString();
      writeJson(DOORS_KEY, doors);
    }
    const door = doors[idx];
    const mediaUrl = door.media_path ? await getBlobUrl(door.media_path) : null;
    return {
      server_now_iso: new Date().toISOString(),
      door: {
        door_number: door.door_number,
        is_unlocked: true,
        unlock_at_utc: new Date(unlockAtMs).toISOString(),
        is_opened: true,
        opened_at: door.opened_at,
        content_type: door.content_type,
        title: door.title,
        text_content: door.text_content,
        voucher_code: door.voucher_code,
        media_mime: door.media_mime,
        media_url: mediaUrl,
      },
    };
  },
};
