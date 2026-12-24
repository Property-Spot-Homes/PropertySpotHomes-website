export const COMPANY_LEGAL_NAME = 'Property Spot Homes Private Limited';
export const COMPANY_BRAND_NAME = 'Property Spot Homes';
export const OFFICIAL_RERA_NUMBER = 'A041242604001';
export const OFFICIAL_CONTACT_EMAIL = 'official@propertyspothomes.com';
export const OFFICIAL_SUPPORT_EMAIL = 'support@propertyspothomes.com';
export const OFFICIAL_SUPPORT_PHONE = '+91 72197 65947';
export const OFFICIAL_WHATSAPP_NUMBER = '+917219765947';
export const OFFICIAL_BUSINESS_HOURS = 'Mon–Sun: 10:30 AM – 7:30 PM';

export const OFFICIAL_STREET_ADDRESS =
  "Shop 12/13, 2nd Floor, The Midtown, Virar Nalasopara Link Road, Near St. Anne's High School, Sri Prastha Complex, Nalasopara West";

export const OFFICIAL_OFFICE_ADDRESS = `${COMPANY_LEGAL_NAME}, ${OFFICIAL_STREET_ADDRESS}, Palghar - 401203`;

export const COMPANY_POSTAL_ADDRESS_JSONLD = {
  '@type': 'PostalAddress',
  streetAddress: OFFICIAL_STREET_ADDRESS,
  addressLocality: 'Palghar',
  addressRegion: 'Maharashtra',
  postalCode: '401203',
  addressCountry: 'IN',
} as const;
