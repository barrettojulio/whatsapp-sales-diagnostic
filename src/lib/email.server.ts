// Sends notification emails from the connected Gmail account.
import { gatewayFetch } from './gateway.server';

const b64 = (s: string) => btoa(Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join(''));
const header = (v: string) => (/^[\x00-\x7F]*$/.test(v) ? v : `=?UTF-8?B?${b64(v)}?=`);

export const Email = {
  async send({ to, subject, html }: { to: string | string[]; subject: string; html: string }) {
    const raw = [
      `To: ${Array.isArray(to) ? to.join(', ') : to}`,
      `Subject: ${header(subject)}`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset="UTF-8"',
      '',
      html,
    ].join('\r\n');
    const data = await gatewayFetch('google_mail', 'GOOGLE_MAIL_API_KEY', '/gmail/v1/users/me/messages/send', {
      method: 'POST',
      body: { raw: b64(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') },
    });
    return { success: true, messageId: String(data.id ?? '') };
  },
};
