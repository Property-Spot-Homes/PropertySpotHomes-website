export type EnquiryGateIntent = 'site_visit' | 'view_number' | 'brochure' | 'view_map';

export const ENQUIRY_UNLOCKED_STORAGE_KEY = 'ps_enquiry_gate_unlocked';

export interface GateModalCopy {
  prefix: string;
  title: string;
  description: string;
  submitLabel: string;
}

/**
 * Safely reads the session-scoped enquiry unlock flag from sessionStorage.
 */
export function readEnquiryUnlockedFlag(): boolean {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return false;
    return window.sessionStorage.getItem(ENQUIRY_UNLOCKED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Safely persists the session-scoped enquiry unlock flag to sessionStorage.
 */
export function writeEnquiryUnlockedFlag(): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    window.sessionStorage.setItem(ENQUIRY_UNLOCKED_STORAGE_KEY, '1');
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

/**
 * Prepends an intent prefix (e.g. "[Brochure]") exactly once without duplicating it.
 */
export function formatEnquiryMessageWithPrefix(
  prefix?: string | null,
  rawMessage?: string | null
): string | undefined {
  const cleanPrefix = prefix?.trim() || '';
  const cleanMessage = rawMessage?.trim() || '';

  if (!cleanPrefix) {
    return cleanMessage || undefined;
  }
  if (!cleanMessage) {
    return cleanPrefix;
  }
  if (cleanMessage.startsWith(cleanPrefix)) {
    return cleanMessage;
  }
  return `${cleanPrefix} ${cleanMessage}`;
}

/**
 * Returns user-facing modal title, prompt copy, CTA label, and message prefix
 * for each high-intent action.
 */
export function getGateModalCopy(
  intent: EnquiryGateIntent,
  subjectTitle?: string
): GateModalCopy {
  const target = subjectTitle?.trim() ? ` for ${subjectTitle.trim()}` : '';

  switch (intent) {
    case 'site_visit':
      return {
        prefix: '[Site Visit]',
        title: 'Schedule a Site Visit',
        description: `Share your contact details${target} and our property advisor will coordinate your visit.`,
        submitLabel: 'Confirm Site Visit Request',
      };
    case 'view_number':
      return {
        prefix: '[View Number]',
        title: 'View Advisor Helpline Number',
        description: `Enter your contact details${target} to view our verified helpline number immediately.`,
        submitLabel: 'Submit & View Number',
      };
    case 'brochure':
      return {
        prefix: '[Brochure]',
        title: 'Download Official Brochure',
        description: `Share your details once${target} to access the official PDF brochure.`,
        submitLabel: 'Submit & Unlock Brochure',
      };
    case 'view_map':
      return {
        prefix: '[View Map]',
        title: 'Unlock Interactive Map & Directions',
        description: `Enter your details once${target} to explore the full map and open Google Maps directions.`,
        submitLabel: 'Submit & Unlock Map',
      };
  }
}
