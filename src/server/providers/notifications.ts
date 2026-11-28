import { db } from '../../db/index.ts';
import { orderNotifications } from '../../db/schema.ts';

export async function dispatchOrderNotification(params: {
  orderId: number;
  orderNumber: string;
  customerPhone: string;
  customerEmail?: string | null;
  statusTag: string;
  message: string;
}) {
  const { orderId, orderNumber, customerPhone, customerEmail, statusTag, message } = params;

  // 1. SMS Gateway (Bangladesh)
  const smsApiKey = process.env.BD_SMS_API_KEY?.trim();
  const smsSenderId = process.env.BD_SMS_SENDER_ID?.trim() || 'itoya';
  let smsProviderStatus = 'sandbox_recorded';

  if (smsApiKey) {
    try {
      const smsEndpoint =
        process.env.BD_SMS_ENDPOINT?.trim() || 'https://bulksmsbd.net/api/smsapi';
      const url = new URL(smsEndpoint);
      url.searchParams.set('api_key', smsApiKey);
      url.searchParams.set('senderid', smsSenderId);
      url.searchParams.set('number', customerPhone);
      url.searchParams.set('message', message);
      const res = await fetch(url.toString());
      smsProviderStatus = res.ok ? 'sent' : `gateway_http_${res.status}`;
    } catch {
      smsProviderStatus = 'gateway_error';
    }
  }

  await db.insert(orderNotifications).values({
    orderId,
    channel: 'sms',
    recipient: customerPhone,
    statusTag,
    message,
    providerStatus: smsProviderStatus,
  });

  // 2. Email via Resend
  if (customerEmail) {
    const resendKey = process.env.RESEND_API_KEY?.trim();
    let emailProviderStatus = 'sandbox_recorded';

    if (resendKey) {
      try {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: process.env.RESEND_FROM_EMAIL || 'itoya studio <hello@itoya.studio>',
            to: [customerEmail],
            subject: `itoya parcel update · ${orderNumber} (${statusTag})`,
            text: message,
          }),
        });
        emailProviderStatus = res.ok ? 'sent' : `resend_http_${res.status}`;
      } catch {
        emailProviderStatus = 'resend_error';
      }
    }

    await db.insert(orderNotifications).values({
      orderId,
      channel: 'email',
      recipient: customerEmail,
      statusTag,
      message,
      providerStatus: emailProviderStatus,
    });
  }
}
