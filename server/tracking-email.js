// The email a buyer gets when their order has a tracking number. Pure: no database, no sending.
// Goes out through the seller's own Brevo account, with their template or with the plain email below.
import { buildConfirmationPayload } from './order-confirmation-email.js';

// Long enough to notice a wrong file and press Undo before anybody is emailed.
export const TRACKING_EMAIL_DELAY_MINUTES = 15;
// A number added long after the order went out is record keeping, not news for the buyer.
export const TRACKING_EMAIL_MAX_DAYS = 30;

const TRACKING_PAGES = [
  [/\bups\b/i, 'https://www.ups.com/track?tracknum='],
  [/\busps\b/i, 'https://tools.usps.com/go/TrackConfirmAction?tLabels='],
  [/\bfed ?ex\b/i, 'https://www.fedex.com/fedextrack/?trknbr='],
  [/\bdhl\b/i, 'https://www.dhl.com/global-en/home/' + 'tracking/tracking-parcel.html?submit=1&tracking-id='],
];

// Only for carriers whose page is known. A wrong link is worse than none.
export const trackingUrl = (carrier, number) => {
  const compact = String(number || '').replace(/[\s-]+/g, '');
  if (!/^[a-z0-9]{6,40}$/i.test(compact)) return '';
  const page = TRACKING_PAGES.find(([name]) => name.test(String(carrier || '')))?.[1];
  return page ? page + compact : '';
};

// Several parcels are saved as "A, B".
export const trackingParcels = (carrier, tracking) => String(tracking || '').split(/\s*,\s*/).filter(Boolean)
  .map(number => ({ number, url:trackingUrl(carrier, number) }));

// Braces too: Brevo reads {{ }} as a placeholder.
const escapeHtml = value => String(value ?? '').replace(/[&<>"'{}]/g, char => `&#${char.charCodeAt(0)};`);
const plain = value => String(value ?? '').replace(/[{}\r\n]+/g, ' ').trim();

const trackingEmailHtml = ({ shop, firstName, carrier, parcels, items, part }) => {
  const line = 'margin:0 0 16px;font-size:16px;line-height:1.5;color:#111827';
  const label = 'margin:0 0 4px;font-size:14px;line-height:1.5;color:#5B6675';
  const single = parcels.length === 1 && parcels[0].url;
  return `<!doctype html><html><body style="margin:0;padding:0;background:#ffffff">
<div style="max-width:560px;margin:0 auto;padding:32px 20px;font-family:Arial,Helvetica,sans-serif">
<p style="${line}">Hi${firstName ? ` ${escapeHtml(firstName)}` : ''},</p>
<p style="${line}">${part ? 'Part of your order' : 'Your order'} from ${escapeHtml(shop)} is on its way.</p>
<p style="${label}">Tracking number${parcels.length > 1 ? 's' : ''}${carrier ? `, ${escapeHtml(carrier)}` : ''}</p>
${parcels.map(parcel => `<p style="${line};font-weight:bold;word-break:break-all">${parcel.url && !single ? `<a href="${escapeHtml(parcel.url)}" style="color:#006FDD">${escapeHtml(parcel.number)}</a>` : escapeHtml(parcel.number)}</p>`).join('\n')}
${single ? `<p style="margin:8px 0 24px"><a href="${escapeHtml(parcels[0].url)}" style="display:inline-block;padding:12px 20px;border-radius:6px;background:#006FDD;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none">Track your parcel</a></p>` : ''}
${items.length ? `<p style="${label}">In your order</p>\n<p style="${line}">${items.map(item => `${escapeHtml(item.qty)} × ${escapeHtml(item.name)}`).join('<br>')}</p>` : ''}
</div></body></html>`;
};

// part: the order goes out from several warehouses, so this parcel does not hold everything.
export const buildTrackingEmail = ({ order, items, sender, carrier, tracking, templateId, part = false }) => {
  const parcels = trackingParcels(carrier, tracking);
  const { bcc, templateId:id, ...base } = buildConfirmationPayload({ order, items, sender, config:{
    templateId,
    extraParams:{
      carrier:carrier || '', tracking_number:tracking, tracking_url:parcels.length === 1 ? parcels[0].url : '', parcels, is_part:part,
    },
  } });
  const mail = { ...base, tags:['tracking-number'] };
  if (templateId) return { ...mail, templateId };
  const { params, ...rest } = mail;
  return {
    ...rest,
    subject:plain(`${part ? 'Part of your order' : 'Your order'} from ${sender.name} has shipped`),
    htmlContent:trackingEmailHtml({ shop:sender.name, firstName:params.first_name, carrier, parcels, items:part ? [] : params.items, part }),
  };
};
