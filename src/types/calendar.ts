export type DoorContentType =
  | 'empty'
  | 'text'
  | 'photo'
  | 'video'
  | 'voice_note'
  | 'voucher';

export interface CalendarRecord {
  id: string;
  creator_id: string;
  recipient_name: string;
  sender_name: string;
  share_token: string;
  is_sent: boolean;
  sent_at: string | null;
  recipient_timezone: string | null;
  envelope_opened_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DoorRecord {
  id: string;
  calendar_id: string;
  door_number: number;
  content_type: DoorContentType;
  title: string | null;
  text_content: string | null;
  voucher_code: string | null;
  media_path: string | null;
  media_mime: string | null;
  media_size_bytes: number;
  opened_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CalendarWithSummary extends CalendarRecord {
  filled_count: number;
  storage_bytes: number;
}

export interface RecipientDoor {
  door_number: number;
  is_unlocked: boolean;
  unlock_at_utc: string;
  is_opened: boolean;
  opened_at: string | null;
  content_type?: DoorContentType;
  title?: string | null;
  text_content?: string | null;
  voucher_code?: string | null;
  media_mime?: string | null;
  media_url?: string | null;
}

export interface RecipientCalendarResponse {
  server_now_iso: string;
  calendar: {
    recipient_name: string;
    sender_name: string;
    recipient_timezone: string;
    envelope_opened: boolean;
  };
  doors: RecipientDoor[];
}

export interface AuthUser {
  id: string;
  email: string;
}
