-- =============================================================================
-- Migration: 20261206_admin_push_subscriptions
-- Purpose  : Store Admin Web Push (VAPID) subscriptions & notification
--            preferences so background push notifications can be delivered
--            to Super Admins even when the browser/PWA is closed.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.platform_admin_push_subscriptions (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email        text,
  endpoint          text NOT NULL UNIQUE,
  p256dh            text,
  auth              text,
  user_agent        text,
  enabled_categories jsonb NOT NULL DEFAULT '{"schools":true,"support":true,"billing":true,"referrals":true,"radar":true,"blog":true,"dashboard":true}'::jsonb,
  is_active         boolean NOT NULL DEFAULT true,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_push_subs_active
  ON public.platform_admin_push_subscriptions (is_active)
  WHERE is_active = true;

ALTER TABLE public.platform_admin_push_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage own push subscriptions" ON public.platform_admin_push_subscriptions;
CREATE POLICY "Admins manage own push subscriptions"
  ON public.platform_admin_push_subscriptions
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
