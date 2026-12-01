-- ============================================================================
-- Migration: 20261201_qr_comic_verification.sql
-- Adds physical Bingäa comic purchase verification & planet slot claim tracking
-- for the exclusive QR Synthesis Gate (/qr-synthesis-gate).
-- ============================================================================

alter table public.profiles
  add column if not exists has_verified_comic_purchase boolean not null default false,
  add column if not exists comic_order_id text,
  add column if not exists planet_claimed boolean not null default false;

create index if not exists idx_profiles_comic_verified
  on public.profiles(has_verified_comic_purchase)
  where has_verified_comic_purchase = true;
