import { supabase } from '../lib/supabase';

const PUSH_ENABLED_KEY = 'platform_admin_push_enabled';
const PUSH_CATEGORIES_KEY = 'platform_admin_push_categories';

export const DEFAULT_PUSH_CATEGORIES = {
  schools: true,
  support: true,
  billing: true,
  referrals: true,
  radar: true,
  blog: true,
  dashboard: true
};

// Helper to convert Base64 URL-safe VAPID public key to Uint8Array
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

class PushNotificationService {
  isSupported() {
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  getPermission() {
    if (!this.isSupported()) return 'unsupported';
    return Notification.permission; // 'default' | 'granted' | 'denied'
  }

  isEnabled() {
    if (!this.isSupported()) return false;
    if (Notification.permission !== 'granted') return false;
    const saved = localStorage.getItem(PUSH_ENABLED_KEY);
    return saved !== null ? saved === 'true' : true;
  }

  setEnabled(enabled) {
    try {
      localStorage.setItem(PUSH_ENABLED_KEY, String(Boolean(enabled)));
    } catch (e) {}
    // Sync active state to Supabase if a subscription exists
    this.syncPreferencesToSupabase().catch(() => {});
  }

  getCategoryPrefs() {
    try {
      const raw = localStorage.getItem(PUSH_CATEGORIES_KEY);
      if (raw) {
        return { ...DEFAULT_PUSH_CATEGORIES, ...JSON.parse(raw) };
      }
    } catch (e) {}
    return { ...DEFAULT_PUSH_CATEGORIES };
  }

  setCategoryPref(category, enabled) {
    const prefs = this.getCategoryPrefs();
    prefs[category] = Boolean(enabled);
    try {
      localStorage.setItem(PUSH_CATEGORIES_KEY, JSON.stringify(prefs));
    } catch (e) {}
    this.syncPreferencesToSupabase().catch(() => {});
    return prefs;
  }

  /**
   * Request OS/Browser Notification permission, enable local+SW push,
   * and register a VAPID Web Push subscription if VITE_VAPID_PUBLIC_KEY is configured.
   */
  async requestPermissionAndEnable() {
    if (!this.isSupported()) {
      return { granted: false, permission: 'unsupported', webPushSubscribed: false };
    }

    let permission = Notification.permission;
    if (permission === 'default') {
      permission = await Notification.requestPermission();
    }

    if (permission !== 'granted') {
      this.setEnabled(false);
      return { granted: false, permission, webPushSubscribed: false };
    }

    this.setEnabled(true);
    const webPushSubscribed = await this.subscribeToWebPush().catch(() => false);

    return { granted: true, permission, webPushSubscribed };
  }

  /**
   * Optional: Subscribe browser PushManager with VAPID key for background push
   * when the PWA/browser tab is completely closed.
   */
  async subscribeToWebPush() {
    const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;
    if (!vapidPublicKey) return false;
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return false;

    const registration = await navigator.serviceWorker.ready;
    if (!registration?.pushManager) return false;

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey)
      });
    }

    if (subscription) {
      await this.saveSubscriptionToSupabase(subscription);
      return true;
    }
    return false;
  }

  async saveSubscriptionToSupabase(subscription) {
    try {
      const json = subscription.toJSON ? subscription.toJSON() : subscription;
      if (!json?.endpoint) return;

      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;
      if (!user) return;

      await supabase
        .from('platform_admin_push_subscriptions')
        .upsert(
          {
            user_id: user.id,
            user_email: user.email || null,
            endpoint: json.endpoint,
            p256dh: json.keys?.p256dh || null,
            auth: json.keys?.auth || null,
            user_agent: navigator.userAgent || null,
            enabled_categories: this.getCategoryPrefs(),
            is_active: this.isEnabled(),
            updated_at: new Date().toISOString()
          },
          { onConflict: 'endpoint' }
        );
    } catch (err) {
      // Table may not be migrated yet — fail silently so OS push still works seamlessly
      console.debug('[PushNotificationService] Supabase subscription sync skipped:', err?.message);
    }
  }

  async syncPreferencesToSupabase() {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager?.getSubscription();
      if (subscription) {
        await this.saveSubscriptionToSupabase(subscription);
      }
    } catch (e) {}
  }

  /**
   * Dispatch a native OS/Browser push notification for any live platform event.
   * Uses ServiceWorkerRegistration.showNotification() when available (mobile PWA & desktop),
   * with automatic fallback to the standard Notification API.
   */
  async sendSystemPush(notification) {
    if (!notification) return false;
    if (!this.isEnabled()) return false;

    const category = notification.category || 'dashboard';
    const prefs = this.getCategoryPrefs();
    if (prefs[category] === false) return false;

    const title = notification.title || 'Labour Platform Admin';
    const rawBody = (notification.message || 'New system activity detected.').trim();
    const body = rawBody.length > 140 ? `${rawBody.slice(0, 137)}...` : rawBody;
    const targetUrl = notification.actionUrl || '/platform/operations';
    const isUrgent = notification.severity === 'urgent' || notification.severity === 'error';
    const logoUrl = typeof window !== 'undefined' ? `${window.location.origin}/logo.png` : '/logo.png';

    const options = {
      body,
      icon: logoUrl,
      badge: logoUrl,
      tag: notification.id || `platform-admin-${category}-${Date.now()}`,
      renotify: true,
      requireInteraction: isUrgent,
      vibrate: isUrgent ? [200, 100, 200, 100, 200] : [150, 75, 150],
      data: {
        url: targetUrl,
        notificationId: notification.id || null,
        category
      }
    };

    try {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration && typeof registration.showNotification === 'function') {
          await registration.showNotification(title, options);
          return true;
        }
      }

      // Direct Notification API fallback (e.g. local Vite dev server before SW activates)
      const nativeNotif = new Notification(title, options);
      nativeNotif.onclick = () => {
        try {
          window.focus();
          window.dispatchEvent(
            new CustomEvent('admin-push-navigate', {
              detail: { url: targetUrl, notificationId: notification.id || null }
            })
          );
          nativeNotif.close();
        } catch (e) {}
      };
      return true;
    } catch (err) {
      console.warn('[PushNotificationService] Could not display OS notification:', err);
      return false;
    }
  }

  async sendTestPush() {
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    // If closed-browser VAPID background push is active, test the full server -> SW pipeline first
    const status = await this.getWebPushStatus();
    if (status.subscribed) {
      try {
        const { data, error } = await supabase.functions.invoke('send-admin-push', {
          body: {
            id: `server_test_${Date.now()}`,
            title: '🔔 Closed-Browser Admin Push Active',
            body: `Server push delivered to this device (${timeStr}). You will receive alerts even when the browser is closed.`,
            category: 'dashboard',
            url: '/platform/operations',
            severity: 'info'
          }
        });
        if (!error && data?.ok && Number(data?.sent || 0) > 0) {
          return true;
        }
      } catch (e) {
        // Fall back to direct OS notification below if Edge Function isn't deployed yet
      }
    }

    return this.sendSystemPush({
      id: `test_push_${Date.now()}`,
      title: '🔔 Admin Push Notifications Active',
      message: `Live system alerts are enabled on this device (${timeStr}). You will be notified of all messages, tickets, payments, and school updates.`,
      category: 'dashboard',
      actionUrl: '/platform/operations',
      severity: 'info'
    });
  }

  /**
   * Check whether VAPID closed-browser background push is configured and subscribed on this device.
   */
  async getWebPushStatus() {
    const vapidConfigured = Boolean(import.meta.env.VITE_VAPID_PUBLIC_KEY);
    if (!vapidConfigured || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      return { vapidConfigured, subscribed: false };
    }
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      const sub = await registration?.pushManager?.getSubscription();
      return { vapidConfigured, subscribed: Boolean(sub) };
    } catch (e) {
      return { vapidConfigured, subscribed: false };
    }
  }

  /**
   * Silently ensure a background VAPID subscription exists when permission is already granted.
   */
  async ensureBackgroundSubscription() {
    if (!this.isEnabled()) return false;
    if (!import.meta.env.VITE_VAPID_PUBLIC_KEY) return false;
    try {
      return await this.subscribeToWebPush();
    } catch (e) {
      return false;
    }
  }
}

export const pushNotificationService = new PushNotificationService();
export default pushNotificationService;
