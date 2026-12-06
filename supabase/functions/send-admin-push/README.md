# Closed-Browser Admin Push Setup (No Firebase Needed)

This Edge Function delivers native W3C Web Push notifications to all subscribed Admin devices even when the browser or mobile PWA is completely closed.

## 1. Run the Database Migration
Run `supabase/migrations/20261206_admin_push_subscriptions.sql` in your Supabase SQL Editor.

## 2. Generate a Free VAPID Key Pair
Run once in any terminal:
```bash
npx web-push generate-vapid-keys
```
This outputs a **Public Key** and a **Private Key**.

## 3. Add Keys to Your App & Supabase Secrets
1. Add the **Public Key** to your frontend `.env` (and Cloudflare Pages / hosting env):
   ```env
   VITE_VAPID_PUBLIC_KEY=your_public_vapid_key_here
   ```
2. Set the secrets on Supabase (replace with your generated keys):
   ```bash
   supabase secrets set VAPID_PUBLIC_KEY="your_public_vapid_key_here"
   supabase secrets set VAPID_PRIVATE_KEY="your_private_vapid_key_here"
   supabase secrets set VAPID_SUBJECT="mailto:admin@labouredu.com"
   supabase secrets set ADMIN_PUSH_WEBHOOK_SECRET="choose-a-strong-random-secret"
   ```

## 4. Deploy the Edge Function
```bash
supabase functions deploy send-admin-push --no-verify-jwt
```

## 5. Connect Supabase Database Webhooks
In **Supabase Dashboard → Database → Webhooks → Create a new hook**:
- **Type:** `Supabase Edge Functions` → select `send-admin-push`
- **HTTP Header:** `x-webhook-secret`: `<your ADMIN_PUSH_WEBHOOK_SECRET>`
- Create hooks for the tables you want closed-browser alerts on:
  - `platform_support_tickets` (`INSERT`, `UPDATE`) — new tickets & message replies
  - `report_schools` (`INSERT`) — new schools joining
  - `wallet_transactions` / `payment_transactions` (`INSERT`) — new payments
  - `platform_agent_payout_requests` (`INSERT`) — agent payout requests
  - `platform_referral_leads` (`INSERT`) — new demo requests & referral leads
  - `platform_security_logs` (`INSERT`) — security alerts

## 6. Activate on Your Phone / Laptop
Open the Admin Portal → click the **Notification Bell** → click **Enable Push** → click **Test Push**. You'll see **Background Push Active** and receive alerts even when the browser is closed!
