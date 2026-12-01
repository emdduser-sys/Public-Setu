import { db } from '../db/index.ts';
import { notifications } from '../db/schema.ts';

interface NotificationDispatchInput {
  notificationType: string;
  recipientEmail?: string | null;
  recipientPhone?: string | null;
  subject: string;
  textBody: string;
  smsBody?: string;
  relatedEntityType?: string;
  relatedEntityId?: number;
}

export async function dispatchConfiguredNotifications(input: NotificationDispatchInput): Promise<void> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const resendFrom = process.env.RESEND_FROM_EMAIL?.trim();

  if (input.recipientEmail && input.recipientEmail.includes('@')) {
    if (resendKey && resendFrom) {
      try {
        const resp = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: resendFrom,
            to: [input.recipientEmail],
            subject: input.subject,
            text: input.textBody,
          }),
        });

        if (resp.ok) {
          await db.insert(notifications).values({
            notificationType: input.notificationType,
            recipient: input.recipientEmail,
            channel: 'email',
            provider: 'resend',
            deliveryStatus: 'sent',
            relatedEntityType: input.relatedEntityType ?? null,
            relatedEntityId: input.relatedEntityId ?? null,
          });
        } else {
          const errText = await resp.text();
          await db.insert(notifications).values({
            notificationType: input.notificationType,
            recipient: input.recipientEmail,
            channel: 'email',
            provider: 'resend',
            deliveryStatus: 'failed',
            failureReason: `HTTP ${resp.status}: ${errText.slice(0, 240)}`,
            relatedEntityType: input.relatedEntityType ?? null,
            relatedEntityId: input.relatedEntityId ?? null,
          });
        }
      } catch (err: any) {
        await db.insert(notifications).values({
          notificationType: input.notificationType,
          recipient: input.recipientEmail,
          channel: 'email',
          provider: 'resend',
          deliveryStatus: 'failed',
          failureReason: err?.message || 'Network error while calling Resend API',
          relatedEntityType: input.relatedEntityType ?? null,
          relatedEntityId: input.relatedEntityId ?? null,
        });
      }
    } else {
      await db.insert(notifications).values({
        notificationType: input.notificationType,
        recipient: input.recipientEmail,
        channel: 'email',
        provider: 'unconfigured',
        deliveryStatus: 'not_configured',
        failureReason: 'RESEND_API_KEY or RESEND_FROM_EMAIL not configured',
        relatedEntityType: input.relatedEntityType ?? null,
        relatedEntityId: input.relatedEntityId ?? null,
      });
    }
  }

  const msg91Key = process.env.MSG91_AUTH_KEY?.trim();
  const msg91Sender = process.env.MSG91_SENDER_ID?.trim();
  const msg91Template = process.env.MSG91_TEMPLATE_ID?.trim();

  if (input.recipientPhone && input.recipientPhone.trim().length >= 10) {
    const cleanPhone = input.recipientPhone.replace(/[^0-9+]/g, '');
    if (msg91Key && msg91Sender && msg91Template) {
      try {
        const resp = await fetch('https://control.msg91.com/api/v5/flow/', {
          method: 'POST',
          headers: {
            authkey: msg91Key,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            template_id: msg91Template,
            sender: msg91Sender,
            short_url: '0',
            recipients: [
              {
                mobiles: cleanPhone,
                message: input.smsBody || input.subject,
              },
            ],
          }),
        });

        if (resp.ok) {
          await db.insert(notifications).values({
            notificationType: input.notificationType,
            recipient: cleanPhone,
            channel: 'sms',
            provider: 'msg91',
            deliveryStatus: 'sent',
            relatedEntityType: input.relatedEntityType ?? null,
            relatedEntityId: input.relatedEntityId ?? null,
          });
        } else {
          const errText = await resp.text();
          await db.insert(notifications).values({
            notificationType: input.notificationType,
            recipient: cleanPhone,
            channel: 'sms',
            provider: 'msg91',
            deliveryStatus: 'failed',
            failureReason: `HTTP ${resp.status}: ${errText.slice(0, 240)}`,
            relatedEntityType: input.relatedEntityType ?? null,
            relatedEntityId: input.relatedEntityId ?? null,
          });
        }
      } catch (err: any) {
        await db.insert(notifications).values({
          notificationType: input.notificationType,
          recipient: cleanPhone,
          channel: 'sms',
          provider: 'msg91',
          deliveryStatus: 'failed',
          failureReason: err?.message || 'Network error while calling MSG91 API',
          relatedEntityType: input.relatedEntityType ?? null,
          relatedEntityId: input.relatedEntityId ?? null,
        });
      }
    } else {
      await db.insert(notifications).values({
        notificationType: input.notificationType,
        recipient: cleanPhone,
        channel: 'sms',
        provider: 'unconfigured',
        deliveryStatus: 'not_configured',
        failureReason: 'MSG91 credentials not configured',
        relatedEntityType: input.relatedEntityType ?? null,
        relatedEntityId: input.relatedEntityId ?? null,
      });
    }
  }
}
