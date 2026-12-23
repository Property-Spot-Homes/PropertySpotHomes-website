export interface NormalizedPhoneResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

/**
 * Validates and normalizes a phone number submitted during registration.
 * Supports 10-digit Indian mobile numbers (with optional +91 / 91 / 0 prefix)
 * as well as international E.164 numbers prefixed with '+' (8-15 digits).
 */
export function normalizeRegistrationPhone(raw: string): NormalizedPhoneResult {
  const trimmed = (raw || '').trim();
  const digits = trimmed.replace(/\D/g, '');

  if (!digits) {
    return {
      valid: false,
      normalized: '',
      error: 'Please enter your phone number.',
    };
  }

  // Indian mobile: 10 digits [6-9]XXXXXXXXX, or prefixed with 91 / 0
  if (digits.length === 10) {
    if (/^[6-9]\d{9}$/.test(digits)) {
      return { valid: true, normalized: `+91 ${digits}` };
    }
    return {
      valid: false,
      normalized: '',
      error: 'Please enter a valid 10-digit mobile number starting with 6-9.',
    };
  }

  if (digits.length === 11 && digits.startsWith('0') && /^[6-9]\d{9}$/.test(digits.slice(1))) {
    return { valid: true, normalized: `+91 ${digits.slice(1)}` };
  }

  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]\d{9}$/.test(digits.slice(2))) {
    return { valid: true, normalized: `+91 ${digits.slice(2)}` };
  }

  // Explicit international format (+CC...) with 8-15 total digits
  if (trimmed.startsWith('+') && digits.length >= 8 && digits.length <= 15) {
    return { valid: true, normalized: `+${digits}` };
  }

  return {
    valid: false,
    normalized: '',
    error: 'Please enter a valid 10-digit Indian mobile number or international number with + country code.',
  };
}

/**
 * Extracts a 10-digit Indian mobile number from stored user metadata (e.g. "+91 9876543210")
 * or user input for lead enquiry and contact forms.
 */
export function toIndianMobile10(raw: string | null | undefined): string {
  const digits = (raw || '').trim().replace(/\D/g, '');
  if (/^[6-9]\d{9}$/.test(digits)) {
    return digits;
  }
  if (digits.length === 11 && digits.startsWith('0') && /^[6-9]\d{9}$/.test(digits.slice(1))) {
    return digits.slice(1);
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]\d{9}$/.test(digits.slice(2))) {
    return digits.slice(2);
  }
  return digits;
}
