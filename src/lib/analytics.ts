/**
 * Property Spot Analytics — GA4 Event Tracking Utility
 * Safe to call from any client component. No-ops on server or if GA4 not loaded.
 */

export const GA_EVENTS = {
  WHATSAPP_CLICK: 'whatsapp_click',
  CALL_CLICK: 'call_click',
  FORM_SUBMIT_PRICE: 'form_submission_price',
  FORM_SUBMIT_VISIT: 'form_submission_visit',
  FORM_SUBMIT_CONTACT: 'form_submission_contact',
} as const;

export type GAEventName = (typeof GA_EVENTS)[keyof typeof GA_EVENTS];

interface EventParams {
  source?: string;
  property_id?: string;
  property_title?: string;
  locality?: string;
  [key: string]: string | number | boolean | undefined;
}

/**
 * Fire a GA4 custom event safely.
 * No-ops if: running server-side, GA4 not loaded, or ID not configured / placeholder.
 */
export function trackEvent(eventName: GAEventName, params?: EventParams): void {
  if (typeof window === 'undefined') return;
  if (!window.gtag) return;
  const gaId = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID;
  if (!gaId || gaId === 'G-XXXXXXXXXX') return;
  window.gtag('event', eventName, params ?? {});
}
