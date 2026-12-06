// Supabase Edge Function: send-admin-push
// Sends W3C Web Push (VAPID) notifications to all active Super Admin devices
// stored in `platform_admin_push_subscriptions` — works even when the browser
// or mobile PWA is completely closed.
//
// Triggered by:
//   1. Supabase Database Webhooks (INSERT / UPDATE on system tables)
//   2. Direct authenticated call from the Admin Portal (e.g. "Test Background Push")

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.8';
import webpush from 'npm:web-push@3.6.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface PushPayload {
  id: string;
  title: string;
  body: string;
  category: string;
  url: string;
  severity: 'info' | 'success' | 'warning' | 'urgent' | 'error';
  icon?: string;
  badge?: string;
  tag?: string;
}

/**
 * Map a Supabase Database Webhook event into a human-readable admin push payload
 */
function buildPayloadFromWebhook(body: Record<string, any>): PushPayload | null {
  const table = String(body.table || '');
  const eventType = String(body.type || 'INSERT').toUpperCase();
  const r = body.record || {};
  const ts = Date.now();

  switch (table) {
    case 'platform_support_tickets':
      if (eventType === 'INSERT') {
        const urgent = r.priority === 'urgent' || r.priority === 'high';
        return {
          id: `ticket_${r.id || ts}`,
          title: '🎧 New Support Ticket Submitted',
          body: `${r.school_name ? `[${r.school_name}] ` : ''}${r.title || r.subject || 'New inquiry'} (${String(r.priority || 'Medium').toUpperCase()})`,
          category: 'support',
          url: '/platform/operations/support',
          severity: urgent ? 'urgent' : 'warning',
        };
      }
      return {
        id: `ticket_upd_${r.id || ts}_${ts}`,
        title: '💬 Support Ticket Updated / New Message',
        body: `${r.school_name ? `[${r.school_name}] ` : ''}${r.title || r.subject || 'Ticket'} — Status: ${String(r.status || 'Updated').toUpperCase()}`,
        category: 'support',
        url: '/platform/operations/support',
        severity: r.priority === 'urgent' ? 'urgent' : 'info',
      };

    case 'platform_support_interventions':
      return {
        id: `intervention_${r.id || ts}`,
        title: '🛡️ New Support Intervention Logged',
        body: r.summary || r.notes || r.action_type || 'An administrative support intervention was recorded.',
        category: 'support',
        url: '/platform/operations/interventions',
        severity: 'info',
      };

    case 'report_schools':
      if (eventType === 'INSERT') {
        return {
          id: `school_${r.id || ts}`,
          title: '🏫 New School Joined!',
          body: `${r.name || 'A new school'} has just registered on Labour Edu.`,
          category: 'schools',
          url: r.id ? `/platform/operations/schools/${r.id}` : '/platform/operations/schools',
          severity: 'success',
        };
      }
      return {
        id: `school_upd_${r.id || ts}_${ts}`,
        title: '🏫 School Profile Updated',
        body: `Configuration or term status changed for ${r.name || 'a school'}.`,
        category: 'schools',
        url: r.id ? `/platform/operations/schools/${r.id}` : '/platform/operations/schools',
        severity: 'info',
      };

    case 'wallet_transactions':
    case 'platform_wallet_transactions':
    case 'payment_transactions':
      return {
        id: `pay_${table}_${r.id || ts}`,
        title: '💳 New Payment / Wallet Top-up',
        body: `GHS ${(Number(r.amount) || 0).toFixed(2)} — ${r.description || r.type || r.status || 'Confirmed'}`,
        category: 'billing',
        url: '/platform/operations/subscriptions',
        severity: 'success',
      };

    case 'platform_agent_payout_requests':
      return {
        id: `payout_${r.id || ts}`,
        title: '💸 New Agent Payout Request',
        body: `GHS ${(Number(r.amount) || 0).toFixed(2)} withdrawal requested (${r.payment_method || 'MoMo'}).`,
        category: 'billing',
        url: '/platform/operations/referrals',
        severity: 'warning',
      };

    case 'platform_referral_leads':
      return {
        id: `lead_${r.id || ts}`,
        title: '📩 New School Demo / Referral Lead',
        body: `${r.school_name || r.contact_name || 'A prospective school'} submitted a request${r.phone ? ` (${r.phone})` : ''}.`,
        category: 'referrals',
        url: '/platform/operations/referrals',
        severity: 'success',
      };

    case 'platform_referral_agents':
      return {
        id: `agent_${r.id || ts}`,
        title: '🤝 New Affiliate Agent Registered',
        body: `${r.full_name || 'New partner'} joined the referral network (${r.referral_code || 'Pending'}).`,
        category: 'referrals',
        url: '/platform/operations/referrals',
        severity: 'info',
      };

    case 'platform_ges_radar_news':
      return {
        id: `radar_${r.id || ts}`,
        title: '📡 New GES Radar Update',
        body: r.title || 'A new GES circular or education directive was detected.',
        category: 'radar',
        url: '/platform/operations/ges-radar',
        severity: 'info',
      };

    case 'platform_broadcast_announcements':
      return {
        id: `broadcast_${r.id || ts}`,
        title: `📢 System Broadcast: ${r.title || 'Announcement'}`,
        body: r.content || 'A new platform-wide broadcast announcement was dispatched.',
        category: 'radar',
        url: '/platform/operations/broadcasts',
        severity: 'info',
      };

    case 'blog_posts':
      if (r.is_published === false) return null;
      return {
        id: `blog_${r.id || ts}`,
        title: `📰 New Blog Post: ${r.title || 'Article'}`,
        body: `Category: ${r.category || 'General'} • Target: ${r.target_role || 'All'}`,
        category: 'blog',
        url: '/platform/operations/blog',
        severity: 'info',
      };

    case 'platform_security_logs':
      return {
        id: `sec_${r.id || ts}`,
        title: `🔐 Security Alert: ${r.event_type || 'System Event'}`,
        body: r.description || r.message || 'New security event detected.',
        category: 'dashboard',
        url: '/platform/developer/security',
        severity: r.severity === 'critical' || r.severity === 'high' ? 'urgent' : 'warning',
      };

    case 'platform_school_timeline_events':
      return {
        id: `timeline_${r.id || ts}`,
        title: `⚡ Dashboard Update: ${r.title || 'Event'}`,
        body: r.description || 'A critical platform event was recorded.',
        category: 'dashboard',
        url: '/platform/operations',
        severity: 'info',
      };

    default:
      return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY');
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY');
    const vapidSubject = Deno.env.get('VAPID_SUBJECT') || 'mailto:admin@labouredu.com';
    const webhookSecret = Deno.env.get('ADMIN_PUSH_WEBHOOK_SECRET');

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(JSON.stringify({ error: 'Supabase environment variables missing.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!vapidPublicKey || !vapidPrivateKey) {
      return new Response(
        JSON.stringify({ error: 'VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY secrets must be set in Supabase Edge Function secrets.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Authorize either via Webhook Secret OR an authenticated Supabase JWT
    const incomingSecret = req.headers.get('x-webhook-secret');
    const authHeader = req.headers.get('authorization') || '';
    const hasValidSecret = Boolean(webhookSecret && incomingSecret === webhookSecret);
    const hasBearerToken = authHeader.toLowerCase().startsWith('bearer ') && authHeader.length > 20;

    if (!hasValidSecret && !hasBearerToken) {
      return new Response(JSON.stringify({ error: 'Unauthorized request.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();

    // Determine payload from either a Database Webhook OR a direct custom push call
    let payload: PushPayload | null = null;
    if (body?.table && body?.record) {
      payload = buildPayloadFromWebhook(body);
    } else if (body?.title) {
      payload = {
        id: body.id || `custom_${Date.now()}`,
        title: String(body.title),
        body: String(body.body || body.message || 'New admin alert.'),
        category: String(body.category || 'dashboard'),
        url: String(body.url || body.actionUrl || '/platform/operations'),
        severity: body.severity || 'info',
      };
    }

    if (!payload) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: 'No push payload generated for event.' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Fetch all active admin device subscriptions
    const { data: subs, error: fetchErr } = await supabase
      .from('platform_admin_push_subscriptions')
      .select('id, endpoint, p256dh, auth, enabled_categories')
      .eq('is_active', true);

    if (fetchErr) throw fetchErr;

    if (!subs || subs.length === 0) {
      return new Response(JSON.stringify({ ok: true, sent: 0, message: 'No active admin push subscriptions.' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const pushJson = JSON.stringify({
      ...payload,
      icon: '/logo.png',
      badge: '/logo.png',
      tag: payload.id,
    });

    let sent = 0;
    let failed = 0;
    const staleIds: string[] = [];

    await Promise.all(
      subs.map(async (sub) => {
        // Respect each device's per-category preference
        const prefs = sub.enabled_categories || {};
        if (prefs[payload!.category] === false) return;
        if (!sub.endpoint || !sub.p256dh || !sub.auth) return;

        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth,
              },
            },
            pushJson,
            { TTL: 86400 }
          );
          sent++;
        } catch (err: any) {
          failed++;
          const status = Number(err?.statusCode || 0);
          // 404 or 410 Gone means the device unsubscribed or uninstalled the PWA
          if (status === 404 || status === 410) {
            staleIds.push(sub.id);
          } else {
            console.warn('[send-admin-push] Delivery error:', status, err?.message);
          }
        }
      })
    );

    // Automatically deactivate expired subscriptions
    if (staleIds.length > 0) {
      await supabase
        .from('platform_admin_push_subscriptions')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .in('id', staleIds);
    }

    return new Response(
      JSON.stringify({ ok: true, sent, failed, deactivated: staleIds.length, category: payload.category }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('[send-admin-push] Unhandled error:', err);
    return new Response(JSON.stringify({ error: err?.message || 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
