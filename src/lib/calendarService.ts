import type {
  AuthUser,
  CalendarRecord,
  CalendarWithSummary,
  DoorContentType,
  DoorRecord,
  RecipientCalendarResponse,
  RecipientDoor,
} from '../types/calendar';
import {localPreviewStore} from './localPreviewStore';
import {isSupabaseConfigured, supabase, supabaseAnonKey, supabaseUrl} from './supabase';

async function callRecipientEdgeFunction<T>(body: Record<string, unknown>): Promise<T> {
  const endpoint = `${supabaseUrl.replace(/\/$/, '')}/functions/v1/recipient-calendar`;
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: supabaseAnonKey,
      ...(session ? {Authorization: `Bearer ${session.access_token}`} : {}),
    },
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => ({}))) as {error?: string} & T;
  if (!res.ok) {
    throw new Error(data.error || 'Unable to load this calendar right now.');
  }
  return data;
}

export const calendarService = {
  async getCurrentUser(): Promise<AuthUser | null> {
    if (!isSupabaseConfigured || !supabase) {
      return localPreviewStore.getSession();
    }
    const {data, error} = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return {
      id: data.user.id,
      email: data.user.email ?? '',
    };
  },

  async signInWithPassword(email: string, password: string): Promise<AuthUser> {
    if (!isSupabaseConfigured || !supabase) {
      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }
      return localPreviewStore.signIn(email);
    }
    const {data, error} = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.user) {
      throw new Error(error?.message || 'Could not sign in with those details.');
    }
    return {
      id: data.user.id,
      email: data.user.email ?? email.trim(),
    };
  },

  async signUpWithPassword(
    email: string,
    password: string
  ): Promise<{user: AuthUser | null; needsEmailConfirmation: boolean}> {
    if (!isSupabaseConfigured || !supabase) {
      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }
      return {
        user: localPreviewStore.signIn(email),
        needsEmailConfirmation: false,
      };
    }
    const {data, error} = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (error) {
      throw new Error(error.message);
    }
    if (!data.session && data.user) {
      return {
        user: null,
        needsEmailConfirmation: true,
      };
    }
    if (!data.user) {
      throw new Error('Unable to create your account right now.');
    }
    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? email.trim(),
      },
      needsEmailConfirmation: false,
    };
  },

  async signOut(): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      localPreviewStore.signOut();
      return;
    }
    await supabase.auth.signOut();
  },

  async listCalendars(creatorId: string): Promise<CalendarWithSummary[]> {
    if (!isSupabaseConfigured || !supabase) {
      return localPreviewStore.listCalendars(creatorId);
    }

    const {data: calendars, error} = await supabase
      .from('calendars')
      .select('*')
      .eq('creator_id', creatorId)
      .order('created_at', {ascending: false});

    if (error) {
      throw new Error('Could not load your calendars.');
    }

    if (!calendars || calendars.length === 0) {
      return [];
    }

    const ids = calendars.map((c) => c.id);
    const {data: doors, error: doorsError} = await supabase
      .from('doors')
      .select('calendar_id, content_type, media_size_bytes')
      .in('calendar_id', ids);

    if (doorsError) {
      throw new Error('Could not load calendar progress.');
    }

    return calendars.map((cal) => {
      const calDoors = (doors ?? []).filter((d) => d.calendar_id === cal.id);
      const filled_count = calDoors.filter((d) => d.content_type !== 'empty').length;
      const storage_bytes = calDoors.reduce(
        (sum, d) => sum + Number(d.media_size_bytes || 0),
        0
      );
      return {
        ...(cal as CalendarRecord),
        filled_count,
        storage_bytes,
      };
    });
  },

  async createCalendar(
    creatorId: string,
    recipientName: string,
    senderName: string
  ): Promise<CalendarRecord> {
    if (!isSupabaseConfigured || !supabase) {
      return localPreviewStore.createCalendar(creatorId, recipientName, senderName);
    }

    const {data, error} = await supabase
      .from('calendars')
      .insert({
        creator_id: creatorId,
        recipient_name: recipientName.trim(),
        sender_name: senderName.trim(),
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Could not create your calendar.');
    }
    return data as CalendarRecord;
  },

  async getCalendarWithDoors(
    creatorId: string,
    calendarId: string
  ): Promise<{calendar: CalendarRecord; doors: DoorRecord[]; totalAccountStorageBytes: number}> {
    if (!isSupabaseConfigured || !supabase) {
      const found = localPreviewStore.getCalendarWithDoors(creatorId, calendarId);
      if (!found) throw new Error('Calendar not found.');
      const all = localPreviewStore.listCalendars(creatorId);
      const totalAccountStorageBytes = all.reduce((sum, c) => sum + c.storage_bytes, 0);
      return {...found, totalAccountStorageBytes};
    }

    const {data: cal, error: calError} = await supabase
      .from('calendars')
      .select('*')
      .eq('id', calendarId)
      .eq('creator_id', creatorId)
      .single();

    if (calError || !cal) {
      throw new Error('Calendar not found or access denied.');
    }

    const {data: doors, error: doorsError} = await supabase
      .from('doors')
      .select('*')
      .eq('calendar_id', calendarId)
      .order('door_number', {ascending: true});

    if (doorsError || !doors) {
      throw new Error('Could not load the 24 doors.');
    }

    const {data: allUserCalendars} = await supabase
      .from('calendars')
      .select('id')
      .eq('creator_id', creatorId);

    let totalAccountStorageBytes = 0;
    if (allUserCalendars && allUserCalendars.length > 0) {
      const {data: allDoors} = await supabase
        .from('doors')
        .select('media_size_bytes')
        .in(
          'calendar_id',
          allUserCalendars.map((c) => c.id)
        );
      totalAccountStorageBytes = (allDoors ?? []).reduce(
        (sum, d) => sum + Number(d.media_size_bytes || 0),
        0
      );
    }

    return {
      calendar: cal as CalendarRecord,
      doors: doors as DoorRecord[],
      totalAccountStorageBytes,
    };
  },

  async updateCalendarNames(
    creatorId: string,
    calendarId: string,
    recipientName: string,
    senderName: string
  ): Promise<CalendarRecord> {
    if (!isSupabaseConfigured || !supabase) {
      return localPreviewStore.updateCalendarNames(
        creatorId,
        calendarId,
        recipientName,
        senderName
      );
    }

    const {data, error} = await supabase
      .from('calendars')
      .update({
        recipient_name: recipientName.trim(),
        sender_name: senderName.trim(),
      })
      .eq('id', calendarId)
      .eq('creator_id', creatorId)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error('Could not update calendar names.');
    }
    return data as CalendarRecord;
  },

  async markCalendarSent(creatorId: string, calendarId: string): Promise<CalendarRecord> {
    if (!isSupabaseConfigured || !supabase) {
      return localPreviewStore.markCalendarSent(creatorId, calendarId);
    }

    const now = new Date().toISOString();
    const {data, error} = await supabase
      .from('calendars')
      .update({
        is_sent: true,
        sent_at: now,
      })
      .eq('id', calendarId)
      .eq('creator_id', creatorId)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error('Could not activate your sharing link.');
    }
    return data as CalendarRecord;
  },

  async deleteCalendar(creatorId: string, calendarId: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      await localPreviewStore.deleteCalendar(creatorId, calendarId);
      return;
    }

    const {data: doors} = await supabase
      .from('doors')
      .select('media_path')
      .eq('calendar_id', calendarId);

    const mediaPaths = (doors ?? [])
      .map((d) => d.media_path)
      .filter((p): p is string => Boolean(p));

    if (mediaPaths.length > 0) {
      await supabase.storage.from('calendar-media').remove(mediaPaths);
    }

    const {error} = await supabase
      .from('calendars')
      .delete()
      .eq('id', calendarId)
      .eq('creator_id', creatorId);

    if (error) {
      throw new Error('Could not delete this calendar.');
    }
  },

  async uploadDoorMedia(
    creatorId: string,
    calendarId: string,
    doorNumber: number,
    blob: Blob,
    mimeType: string,
    extension: string,
    previousMediaPath?: string | null
  ): Promise<{mediaPath: string; mediaMime: string; mediaSizeBytes: number}> {
    const filePath = `${creatorId}/${calendarId}/door-${doorNumber}-${crypto.randomUUID()}.${extension}`;

    if (!isSupabaseConfigured || !supabase) {
      if (previousMediaPath) {
        await localPreviewStore.removeMedia(previousMediaPath);
      }
      await localPreviewStore.uploadMedia(filePath, blob);
      return {
        mediaPath: filePath,
        mediaMime: mimeType,
        mediaSizeBytes: blob.size,
      };
    }

    const {error: uploadError} = await supabase.storage
      .from('calendar-media')
      .upload(filePath, blob, {
        contentType: mimeType,
        upsert: false,
      });

    if (uploadError) {
      throw new Error(uploadError.message || 'Could not upload media file.');
    }

    if (previousMediaPath) {
      await supabase.storage.from('calendar-media').remove([previousMediaPath]);
    }

    return {
      mediaPath: filePath,
      mediaMime: mimeType,
      mediaSizeBytes: blob.size,
    };
  },

  async removeDoorMedia(mediaPath: string): Promise<void> {
    if (!mediaPath) return;
    if (!isSupabaseConfigured || !supabase) {
      await localPreviewStore.removeMedia(mediaPath);
      return;
    }
    await supabase.storage.from('calendar-media').remove([mediaPath]);
  },

  async getCreatorSignedMediaUrl(mediaPath: string): Promise<string | null> {
    if (!mediaPath) return null;
    if (!isSupabaseConfigured || !supabase) {
      return localPreviewStore.getSignedMediaUrl(mediaPath);
    }
    const {data, error} = await supabase.storage
      .from('calendar-media')
      .createSignedUrl(mediaPath, 600);
    if (error || !data) return null;
    return data.signedUrl;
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
    if (!isSupabaseConfigured || !supabase) {
      return localPreviewStore.saveDoor(creatorId, calendarId, doorNumber, patch);
    }

    const {data, error} = await supabase
      .from('doors')
      .update({
        content_type: patch.content_type,
        title: patch.title ?? null,
        text_content: patch.text_content ?? null,
        voucher_code: patch.voucher_code ?? null,
        media_path: patch.media_path ?? null,
        media_mime: patch.media_mime ?? null,
        media_size_bytes: patch.media_size_bytes ?? 0,
      })
      .eq('calendar_id', calendarId)
      .eq('door_number', doorNumber)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Could not save door changes.');
    }
    return data as DoorRecord;
  },

  // Recipient Edge Function methods
  async fetchRecipientCalendar(
    token: string,
    timezone: string
  ): Promise<RecipientCalendarResponse> {
    if (!isSupabaseConfigured || !supabase) {
      return localPreviewStore.fetchRecipientCalendar(token, timezone);
    }
    return callRecipientEdgeFunction<RecipientCalendarResponse>({
      action: 'fetch',
      token,
      timezone,
    });
  },

  async openRecipientEnvelope(token: string, timezone: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      localPreviewStore.openEnvelope(token, timezone);
      return;
    }
    await callRecipientEdgeFunction({
      action: 'open_envelope',
      token,
      timezone,
    });
  },

  async openRecipientDoor(
    token: string,
    doorNumber: number
  ): Promise<{server_now_iso: string; door: RecipientDoor}> {
    if (!isSupabaseConfigured || !supabase) {
      return localPreviewStore.openRecipientDoor(token, doorNumber);
    }
    return callRecipientEdgeFunction<{server_now_iso: string; door: RecipientDoor}>({
      action: 'open_door',
      token,
      door_number: doorNumber,
    });
  },
};
