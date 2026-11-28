-- Tabel sibling di proyek Neon photobooth-rn-jawa (winter-block-36732526).
-- Terpisah dari public.photos. Sudah diterapkan di cabang main.
-- Klien tidak memakai connection string; hanya Function URL.

create table if not exists public.voice_wishes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  text text not null default '',
  content_type text not null,
  byte_size integer not null check (byte_size > 0 and byte_size <= 2097152),
  audio_data bytea not null
);

create index if not exists voice_wishes_created_at_idx on public.voice_wishes (created_at desc);

alter table public.voice_wishes enable row level security;
revoke all on public.voice_wishes from public;

-- public.delete_voice_wishes(ids, pin) memakai private.check_pin (PIN diverifikasi di server).
-- Anon tidak mendapat GRANT; hanya role Function yang membaca/menulis.
