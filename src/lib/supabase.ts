export { supabase, isSupabaseConfigured } from './supabaseClient';

export type UserRole = 'FREE' | 'GUEST' | 'VIP_GUEST' | 'SUBSCRIBER' | 'ANNUAL_PASS' | 'CREATOR';

export interface Profile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  full_name: string;
  avatar_url?: string | null;
  role: UserRole;
  has_vip_pass?: boolean;
  subscription_status?: string; // 'active' | 'inactive' | 'trialing' | 'canceled'
  vip_code_redeemed?: string | null;
  is_vip?: boolean;
  is_subscriber?: boolean;
  is_annual_member?: boolean;
  stripe_customer_id?: string;
  stripe_subscription_id?: string;
  subscription_renewal_date?: string;
  subscription_cancel_at_period_end?: boolean;
  unlocked_assets?: string[];
  world_creation_slots?: number;
  has_world_synthesis?: boolean;
  has_verified_comic_purchase?: boolean;
  comic_order_id?: string | null;
  planet_claimed?: boolean;
  contest_submission_id?: string | null;
  has_submitted_contest?: boolean;
  // Creator Portfolios & Artist Verification
  username?: string;
  bio?: string;
  social_links?: {
    twitter?: string;
    instagram?: string;
    soundcloud?: string;
    spotify?: string;
    artstation?: string;
    website?: string;
  };
  is_artist?: boolean;
  portfolio_likes_count?: number;
  // Pioneer 2027 Pre-Launch Status & Sector Claim
  is_pioneer?: boolean;
  pioneer_badge?: string; // '[PIONEER-2027]'
  claimed_sector?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface VipTokenRecord {
  id: string;
  token_code: string;
  is_claimed: boolean;
  claimed_by_user_id?: string | null;
  claimed_holder_name?: string | null;
  claimed_holder_email?: string | null;
  claimed_at?: string | null;
  created_at?: string;
  updated_at?: string;
}
