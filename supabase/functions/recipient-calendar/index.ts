import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const CALENDAR_YEAR = 2026;
const CALENDAR_MONTH_INDEX = 11; // December (0-indexed)
const SIGNED_URL_TTL_SECONDS = 300; // 5 minutes

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function validateTimeZone(tz: unknown): string {
  if (typeof tz !== 'string' || tz.trim().length === 0 || tz.length > 100) {
    return 'UTC';
  }
  const trimmed = tz.trim();
  try {
    Intl.DateTimeFormat('en-GB', {timeZone: trimmed});
    return trimmed;
  } catch {
    return 'UTC';
  }
}

function getWallClockOffsetMs(utcMs: number, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(new Date(utcMs));
  const lookup: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      lookup[part.type] = Number(part.value);
    }
  }

  const hour = lookup.hour === 24 ? 0 : lookup.hour;
  const wallAsUtcMs = Date.UTC(
    lookup.year,
    lookup.month - 1,
    lookup.day,
    hour,
    lookup.minute,
    lookup.second
  );
  return wallAsUtcMs - utcMs;
}

function getUnlockUtcMs(doorNumber: number, timeZone: string): number {
  const targetLocalAsUtc = Date.UTC(CALENDAR_YEAR, CALENDAR_MONTH_INDEX, doorNumber, 0, 0, 0);
  const firstOffset = getWallClockOffsetMs(targetLocalAsUtc, timeZone);
  const refined = targetLocalAsUtc - firstOffset;
  const secondOffset = getWallClockOffsetMs(refined, timeZone);
  return targetLocalAsUtc - secondOffset;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {headers: corsHeaders});
  }

  if (req.method !== 'POST') {
    return jsonResponse({error: 'Method not allowed'}, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({error: 'Server configuration is incomplete.'}, 500);
  }

  let payload: {
    action?: string;
    token?: string;
    timezone?: string;
    door_number?: number;
  };

  try {
    payload = await req.json();
  } catch {
    return jsonResponse({error: 'Invalid request body.'}, 400);
  }

  const token = typeof payload.token === 'string' ? payload.token.trim() : '';
  if (!/^[A-Za-z0-9_-]{24,128}$/.test(token)) {
    return jsonResponse({error: 'This calendar link appears invalid.'}, 404);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {persistSession: false, autoRefreshToken: false},
  });

  // Look up the sent calendar by unguessable share_token
  const {data: calendar, error: calError} = await admin
    .from('calendars')
    .select(
      'id, creator_id, recipient_name, sender_name, is_sent, recipient_timezone, envelope_opened_at'
    )
    .eq('share_token', token)
    .eq('is_sent', true)
    .maybeSingle();

  if (calError) {
    return jsonResponse({error: 'Unable to load this calendar right now.'}, 500);
  }
  if (!calendar) {
    return jsonResponse({error: 'We could not find a calendar at this link.'}, 404);
  }

  // The creator testing their own link must not record anything for the recipient
  const jwt = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  const isCreator = jwt
    ? (await admin.auth.getUser(jwt)).data.user?.id === calendar.creator_id
    : false;

  // Only sign files stored inside this calendar's own folder
  const ownsMedia = (path: string) =>
    path.startsWith(`${calendar.creator_id}/${calendar.id}/`);

  // Save recipient timezone on first open and keep it fixed thereafter
  let effectiveTimezone = calendar.recipient_timezone as string | null;
  if (!effectiveTimezone && payload.timezone && !isCreator) {
    const validatedTz = validateTimeZone(payload.timezone);
    await admin
      .from('calendars')
      .update({recipient_timezone: validatedTz})
      .eq('id', calendar.id)
      .is('recipient_timezone', null);

    const {data: refreshedCal} = await admin
      .from('calendars')
      .select('recipient_timezone')
      .eq('id', calendar.id)
      .single();

    effectiveTimezone = refreshedCal?.recipient_timezone ?? validatedTz;
  }

  const resolvedTimezone = effectiveTimezone || validateTimeZone(payload.timezone);
  const serverNowMs = Date.now();
  const serverNowIso = new Date(serverNowMs).toISOString();

  if (payload.action === 'open_envelope') {
    if (!calendar.envelope_opened_at && !isCreator) {
      await admin
        .from('calendars')
        .update({envelope_opened_at: serverNowIso})
        .eq('id', calendar.id)
        .is('envelope_opened_at', null);
    }

    return jsonResponse({
      ok: true,
      recipient_timezone: resolvedTimezone,
      envelope_opened_at: calendar.envelope_opened_at ?? serverNowIso,
      server_now_iso: serverNowIso,
    });
  }

  if (payload.action === 'open_door') {
    const doorNumber = Number(payload.door_number);
    if (!Number.isInteger(doorNumber) || doorNumber < 1 || doorNumber > 24) {
      return jsonResponse({error: 'Invalid door number.'}, 400);
    }

    const unlockAtMs = getUnlockUtcMs(doorNumber, resolvedTimezone);
    if (serverNowMs < unlockAtMs) {
      return jsonResponse(
        {
          error: `Door ${doorNumber} unlocks at 00:00 on ${doorNumber} December 2026.`,
          unlock_at_utc: new Date(unlockAtMs).toISOString(),
          server_now_iso: serverNowIso,
        },
        403
      );
    }

    const {data: door, error: doorError} = await admin
      .from('doors')
      .select(
        'door_number, content_type, title, text_content, voucher_code, media_path, media_mime, opened_at'
      )
      .eq('calendar_id', calendar.id)
      .eq('door_number', doorNumber)
      .single();

    if (doorError || !door) {
      return jsonResponse({error: 'Door could not be loaded.'}, 404);
    }

    let openedAt = door.opened_at;
    if (!openedAt && !isCreator) {
      await admin
        .from('doors')
        .update({opened_at: serverNowIso})
        .eq('calendar_id', calendar.id)
        .eq('door_number', doorNumber)
        .is('opened_at', null);
      openedAt = serverNowIso;
    }

    let mediaUrl: string | null = null;
    if (
      door.media_path &&
      ownsMedia(door.media_path) &&
      (door.content_type === 'photo' ||
        door.content_type === 'video' ||
        door.content_type === 'voice_note')
    ) {
      const {data: signed} = await admin.storage
        .from('calendar-media')
        .createSignedUrl(door.media_path, SIGNED_URL_TTL_SECONDS);
      mediaUrl = signed?.signedUrl ?? null;
    }

    return jsonResponse({
      server_now_iso: serverNowIso,
      door: {
        door_number: door.door_number,
        is_unlocked: true,
        unlock_at_utc: new Date(unlockAtMs).toISOString(),
        is_opened: true,
        opened_at: openedAt,
        content_type: door.content_type,
        title: door.title,
        text_content: door.text_content,
        voucher_code: door.voucher_code,
        media_mime: door.media_mime,
        media_url: mediaUrl,
      },
    });
  }

  // Default action: 'fetch'
  const {data: doors, error: doorsError} = await admin
    .from('doors')
    .select(
      'door_number, content_type, title, text_content, voucher_code, media_path, media_mime, opened_at'
    )
    .eq('calendar_id', calendar.id)
    .order('door_number', {ascending: true});

  if (doorsError || !doors) {
    return jsonResponse({error: 'Unable to load the advent doors.'}, 500);
  }

  const sanitizedDoors = await Promise.all(
    doors.map(async (door) => {
      const unlockAtMs = getUnlockUtcMs(door.door_number, resolvedTimezone);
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

      let mediaUrl: string | null = null;
      if (
        door.media_path &&
        ownsMedia(door.media_path) &&
        (door.content_type === 'photo' ||
          door.content_type === 'video' ||
          door.content_type === 'voice_note')
      ) {
        const {data: signed} = await admin.storage
          .from('calendar-media')
          .createSignedUrl(door.media_path, SIGNED_URL_TTL_SECONDS);
        mediaUrl = signed?.signedUrl ?? null;
      }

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

  return jsonResponse({
    server_now_iso: serverNowIso,
    calendar: {
      recipient_name: calendar.recipient_name,
      sender_name: calendar.sender_name,
      recipient_timezone: resolvedTimezone,
      envelope_opened: Boolean(calendar.envelope_opened_at),
    },
    doors: sanitizedDoors,
  });
});
