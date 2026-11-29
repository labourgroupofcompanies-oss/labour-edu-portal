/**
 * Enterprise Agent Notification Service (WhatsApp-Only Edition)
 * Zero SMS cost, 100% formatted, interactive WhatsApp notifications with direct action deep-links.
 */

export const agentNotificationService = {
  /**
   * Format phone number to international WhatsApp standard (Ghana: 233...)
   */
  formatPhoneToWhatsApp(phone) {
    if (!phone) return '';
    let digits = String(phone).replace(/[^0-9]/g, '');
    if (digits.startsWith('0') && digits.length === 10) {
      digits = '233' + digits.slice(1);
    } else if (digits.startsWith('233')) {
      // already good
    }
    return digits;
  },

  /**
   * Create direct WhatsApp click-to-chat URL
   */
  createWhatsAppUrl(recipientPhone, messageText) {
    const waPhone = this.formatPhoneToWhatsApp(recipientPhone);
    const encoded = encodeURIComponent(messageText);
    return waPhone ? `https://wa.me/${waPhone}?text=${encoded}` : `https://api.whatsapp.com/send?text=${encoded}`;
  },

  /**
   * Notification 1: When a new school registers with the agent's code
   */
  formatSchoolRegisteredAlert(agent, school) {
    const schoolName = school.name || school.schoolName || 'A new school';
    const agentName = agent.fullName || 'Partner';
    const code = agent.referralCode || '';

    const hostUrl = typeof window !== 'undefined' ? window.location.origin : 'https://app.labouredu.com';
    const text = 
`🔔 *Labour Edu Partner Update*

Hello *${agentName}*, great news! 🎉
*${schoolName}* just registered on Labour Educational Portal using your partner code: \`${code}\`.

📋 *Status:* Onboarding / Free Onboarding Term
💰 *Your Benefit:* When this school pays their first term subscription fee, you will receive *50% of the entire fee* credited to your partner balance!

Log in to track your schools:
${hostUrl}/agent/portal`;

    return {
      recipientPhone: agent.phone,
      text,
      url: this.createWhatsAppUrl(agent.phone, text)
    };
  },

  /**
   * Notification 2: When a referred school pays their subscription & 50% is credited
   */
  formatCommissionEarnedAlert(agent, commission) {
    const agentName = agent.fullName || 'Partner';
    const schoolName = commission.schoolName || 'Your referred school';
    const amount = Number(commission.commissionAmount || 0).toFixed(2);
    const subPaid = Number(commission.schoolSubscriptionPaid || 0).toFixed(2);
    const term = `${commission.term || 'Term 1'} (${commission.academicYear || ''})`;

    const hostUrl = typeof window !== 'undefined' ? window.location.origin : 'https://app.labouredu.com';
    const text = 
`🎉 *Cha-Ching! 50% Commission Received!*

Congratulations *${agentName}*! 🥳
*${schoolName}* has successfully paid their term subscription (*GH₵ ${subPaid}* for ${term}).

💰 *Your 50% Share:* *+GH₵ ${amount}*
Your partner wallet has been credited and is *available for immediate withdrawal*!

📲 *Request your payment now to your MoMo:*
${hostUrl}/agent/portal`;

    return {
      recipientPhone: agent.phone,
      text,
      url: this.createWhatsAppUrl(agent.phone, text)
    };
  },

  /**
   * Notification 3: When Super Admin disburses the payout to agent's MoMo
   */
  formatPayoutDisbursedAlert(agent, payoutRequest) {
    const agentName = agent.fullName || 'Partner';
    const amount = Number(payoutRequest.amount || 0).toFixed(2);
    const contact = payoutRequest.payoutContact || agent.phone;
    const network = payoutRequest.payoutNetwork || 'Mobile Money';
    const ref = payoutRequest.disbursalReference || 'MM-CONFIRMED';

    const hostUrl = typeof window !== 'undefined' ? window.location.origin : 'https://app.labouredu.com';
    const text = 
`✅ *Labour Edu Partner Payout Disbursed!*

Hello *${agentName}*,
Your withdrawal request of *GH₵ ${amount}* has been successfully processed and transferred!

📱 *Destination:* ${contact} (${network})
🧾 *Transaction Reference / Receipt:* \`${ref}\`
⏰ *Date:* ${new Date().toLocaleDateString()}

Thank you for being a valued education partner! Continue referring schools to earn 50% per school.
${hostUrl}/agent/portal`;

    return {
      recipientPhone: contact,
      text,
      url: this.createWhatsAppUrl(contact, text)
    };
  },

  getSchoolOnboardingUrl(code = '') {
    const rawBase = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SCHOOL_PORTAL_URL) || 'https://app.labouredu.com';
    const base = rawBase.replace(/laboureducation\.com/gi, 'labouredu.com').replace(/\/+$/, '');
    const cleanCode = String(code || '').trim();
    return cleanCode ? `${base}/onboarding?ref=${encodeURIComponent(cleanCode)}` : `${base}/onboarding`;
  },

  /**
   * Notification 4: Send Account Credentials & Access Link to Referrer via WhatsApp
   */
  formatAgentCredentialsAlert(agent, password = '') {
    const agentName = agent.fullName || 'Partner';
    const code = agent.referralCode || '';
    const phone = agent.phone || '';
    const portalOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://app.labouredu.com';
    const portalUrl = `${portalOrigin}/agent/portal/${code}`;
    const signupUrl = this.getSchoolOnboardingUrl(code);

    const displayPwd = (password && !password.startsWith('pbkdf2$'))
      ? password
      : (agent.password && !agent.password.startsWith('pbkdf2$'))
        ? agent.password
        : '[Your Chosen Secret Password]';

    const text = 
`👋 *Welcome to Labour Educational Partner Portal!*

Hello *${agentName}*, your official partner account is ready.

🔑 *Your Login Credentials:*
• Phone / Code: \`${phone}\` or \`${code}\`
• Password: \`${displayPwd}\`
• Commission Rate: *${Number(agent.commissionRate || 50)}% for 1 Term*

📲 *Access Your Partner Dashboard:*
👉 ${portalUrl}

🔗 *Your Unique Link for New Schools to Join:*
👉 ${signupUrl}

Share your link or partner code with schools and earn 50% commission on every school's first subscription payment!`;

    return {
      recipientPhone: phone,
      text,
      url: this.createWhatsAppUrl(phone, text)
    };
  },

  /**
   * Headteacher Pitch & Demo invitation scripts (For Agent Marketing Kit)
   */
  getMarketingScripts(agent) {
    const name = agent.fullName || 'Education Representative';
    const code = agent.referralCode || 'PARTNER';
    const regLink = this.getSchoolOnboardingUrl(code);

    return [
      {
        id: 'whatsapp_quick_pitch',
        title: '📱 WhatsApp Message (To Headteachers & Proprietors)',
        description: 'Pain-focused, conversational message for school owners and headteachers.',
        text: 
`Good day Sir/Madam, 👋

Every end of term, teachers spend days and late nights manually calculating SBA scores, ranking students, and writing out report cards — and one small arithmetic error means redoing sheets all over again.

If you'd like to take that pressure off your teachers this term, there's a simple system built for Ghanaian schools that handles SBA calculations, class positions, and clean printable terminal reports in minutes (even without internet).

Your school gets the entire first term free, and the support team uploads your learners and trains your teachers at no cost — so there's zero stress getting started.

You can take a quick look or set up your school here:
👉 ${regLink}

Warm regards,
*${name}*`
      },
      {
        id: 'whatsapp_pta_meeting',
        title: '🏫 Message for School WhatsApp Groups & Associations',
        description: 'Peer-to-peer message for private school association groups and headteacher circles.',
        text: 
`Good day fellow educators and school leaders, 👋

How many late nights do our teachers still spend at the end of every term adding up continuous assessment scores, figuring out class positions, and writing terminal report cards by hand?

Many schools are now cutting that whole process down from weeks to minutes — without needing constant internet or stressing teachers with complicated tech. Everything from SBA grading to printable GES-ready report cards is handled automatically, and the support team even helps upload learners and train staff for free.

If your school wants to test it out with the first term completely free (no upfront cost), you can check it out here:
👉 ${regLink}`
      },
      {
        id: 'phone_call_elevator_pitch',
        title: '📞 60-Second Phone Call Script',
        description: 'Natural, pain-led opener when speaking directly with a headteacher over the phone.',
        text: 
`"Good day Mr./Mrs. [Headteacher Name], my name is ${name}. I'm just checking in quickly — how are your teachers coping with end-of-term report cards and SBA calculations lately?

I ask because a lot of headteachers tell us their staff lose whole weekends doing manual totals and handwriting reports, only to still catch mistakes before vacation day.

We're helping schools cut that down to a few minutes — it works even offline, the first term is completely free, and our team uploads your learners and trains your teachers for you. Would it be okay if I send you a quick link on WhatsApp so you can look at it when you're free? (${regLink})"`
      }
    ];
  }
};

export default agentNotificationService;
