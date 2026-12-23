export type LegalPageSlug =
  | 'privacy-policy'
  | 'terms'
  | 'disclaimer'
  | 'cookie-policy';

export interface ContactPageData {
  heroTitle: string;
  heroSubtitle: string;
  infoHeading: string;
  officeAddress: string;
  contactPhone: string;
  contactEmail: string;
  businessHours: string;
  mapEmbedUrl: string;
  formHeading: string;
  formSubtitle: string;
  roleOptions: string[];
  submitButtonText: string;
  successTitle: string;
  successMessage: string;
}

export interface LocalitySeoFaqItem {
  question: string;
  answer: string;
}

export interface LocalitySeoTemplatesData {
  metaTitleTemplate: string;
  metaDescriptionTemplate: string;
  corridorBadgeTemplate: string;
  heroTitleTemplate: string;
  listingsTitleTemplate: string;
  listingsSubtitleTemplate: string;
  blogHeadingTemplate: string;
  blogSubtitleTemplate: string;
  faqs: LocalitySeoFaqItem[];
}

export interface LegalSection {
  id: string;
  heading: string;
  body: string;
}

export interface LegalPageData {
  slug: LegalPageSlug;
  title: string;
  lastUpdated: string;
  status: 'Published' | 'Draft';
  intro: string;
  sections: LegalSection[];
  metaTitle: string;
  metaDescription: string;
}

export const DEFAULT_CONTACT_PAGE_DATA: ContactPageData = {
  heroTitle: 'Contact',
  heroSubtitle:
    "Have a question about a property? Looking to list your home? We're here to help you every step of the way.",
  infoHeading: 'Get in Touch',
  officeAddress:
    "Property Spot Homes Private Limited, Shop 12/13, 2nd Floor, The Midtown, Virar Nalasopara Link Road, Near St. Anne's High School, Sri Prastha Complex, Nalasopara West, Palghar - 401203",
  contactPhone: '+91 72197 65947',
  contactEmail: 'official@propertyspothomes.com',
  businessHours: 'Mon–Sun: 10:30 AM – 7:30 PM',
  mapEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d120485.49258908127!2d72.7303038!3d19.4287895!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3be7a900743ea9bb%3A0x8c0961a6d5e2d164!2sProperty%20Spot%20Homes%20Private%20Limited!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin',
  formHeading: 'Send us a Message',
  formSubtitle: "Fill out the form below and we'll contact you shortly.",
  roleOptions: [
    'Buyer looking for a property',
    'Homeowner looking to sell / rent',
    'Investor / Developer',
    'General Inquiry',
  ],
  submitButtonText: 'Send Message',
  successTitle: 'Message Sent!',
  successMessage:
    'Thank you for reaching out. One of our local property advisors will get back to you within 2 hours.',
};

export const DEFAULT_LOCALITY_SEO_TEMPLATES: LocalitySeoTemplatesData = {
  metaTitleTemplate: 'Properties in {locality} ({region}) | Property Spot Homes',
  metaDescriptionTemplate:
    'Explore verified 1 BHK, 2 BHK, and residential properties for sale & rent in {locality}. Avg. price ₹ {avgPrice}/sq.ft. Direct RERA-verified listings.',
  corridorBadgeTemplate: '{region} Corridor',
  heroTitleTemplate: 'Properties in {locality}',
  listingsTitleTemplate: 'All Properties in {locality}',
  listingsSubtitleTemplate:
    'Discover 1 BHK, 2 BHK, and luxury homes currently available for sale or rent in {locality}.',
  blogHeadingTemplate: 'Read Our {locality} Property Guides',
  blogSubtitleTemplate:
    'Expert advice for buyers and investors in the {region} corridor.',
  faqs: [
    {
      question: 'What is the average property price in {locality}?',
      answer:
        'The average residential asking price in {locality} is around ₹ {avgPrice} per sq.ft, depending on project amenities, proximity to the station, and possession status.',
    },
    {
      question: 'Are projects in {locality} RERA verified?',
      answer:
        'Yes, all new projects listed on Property Spot Homes in {locality} include MahaRERA registration details so buyers can verify compliance independently.',
    },
  ],
};

export const DEFAULT_LEGAL_PAGES: Record<LegalPageSlug, LegalPageData> = {
  'privacy-policy': {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    lastUpdated: 'December 2026',
    status: 'Published',
    intro:
      'At Property Spot Homes ("we," "us," or "our"), accessible from propertyspothomes.com, one of our main priorities is the privacy of our visitors. This Privacy Policy document contains types of information that is collected and recorded by Property Spot Homes and how we use it.',
    sections: [
      {
        id: 'info-collect',
        heading: '1. Information we collect',
        body: 'The personal information that you are asked to provide, and the reasons why you are asked to provide it, will be made clear to you at the point we ask you to provide your personal information.\n\nIf you contact us directly, we may receive additional information about you such as your name, email address, phone number, the contents of the message and/or attachments you may send us, and any other information you may choose to provide.',
      },
      {
        id: 'how-use',
        heading: '2. How we use your information',
        body: 'We use the information we collect in various ways, including to:\n- Provide, operate, and maintain our website\n- Improve, personalize, and expand our website\n- Understand and analyze how you use our website\n- Develop new products, services, features, and functionality\n- Communicate with you, either directly or through one of our partners, including for customer service, to provide you with updates and other information relating to the website, and for marketing and promotional purposes',
      },
      {
        id: 'ai-assistant',
        heading: '3. AI Assistant Data',
        body: 'When you use our AI property assistant, your prompts and conversation context may be processed securely via Cloudflare Workers AI to generate responses from verified Property Spot Homes listings and guides. Conversations are not stored permanently for third-party model training, and AI chat access is restricted to signed-in members.',
      },
      {
        id: 'log-files',
        heading: '4. Log Files',
        body: "Property Spot Homes follows a standard procedure of using log files. These files log visitors when they visit websites. All hosting companies do this and a part of hosting services' analytics. The information collected by log files include internet protocol (IP) addresses, browser type, Internet Service Provider (ISP), date and time stamp, referring/exit pages, and possibly the number of clicks.",
      },
      {
        id: 'contact-us',
        heading: '5. Contact Us',
        body: 'If you have any questions or suggestions about our Privacy Policy, do not hesitate to contact us at official@propertyspothomes.com or visit Property Spot Homes Private Limited, Shop 12/13, 2nd Floor, The Midtown, Virar Nalasopara Link Road, Near St. Anne\'s High School, Sri Prastha Complex, Nalasopara West, Palghar - 401203.',
      },
    ],
    metaTitle: 'Privacy Policy | Property Spot Homes',
    metaDescription:
      'Read the Property Spot Homes Privacy Policy covering how we collect, use, and protect your personal information.',
  },
  terms: {
    slug: 'terms',
    title: 'Terms and Conditions',
    lastUpdated: 'September 2026',
    status: 'Published',
    intro:
      "Welcome to Property Spot Homes! These terms and conditions outline the rules and regulations for the use of Property Spot Homes' Website, located at propertyspothomes.com.",
    sections: [
      {
        id: 'acceptance',
        heading: '1. Acceptance of Terms',
        body: 'By accessing this website we assume you accept these terms and conditions. Do not continue to use Property Spot Homes if you do not agree to take all of the terms and conditions stated on this page.',
      },
      {
        id: 'cookies',
        heading: '2. Cookies',
        body: "We employ the use of cookies. By accessing Property Spot Homes, you agreed to use cookies in agreement with Property Spot Homes' Privacy Policy.",
      },
      {
        id: 'license',
        heading: '3. License',
        body: 'Unless otherwise stated, Property Spot Homes and/or its licensors own the intellectual property rights for all material on Property Spot Homes. All intellectual property rights are reserved. You may access this from Property Spot Homes for your own personal use subjected to restrictions set in these terms and conditions.',
      },
      {
        id: 'listings',
        heading: '4. Property Listings',
        body: 'Property Spot Homes aims to provide accurate information regarding property listings. However, we do not guarantee the absolute accuracy, completeness, or reliability of any property descriptions, pricing, or availability. Users are advised to independently verify all information before making any real estate decisions.',
      },
      {
        id: 'disclaimer',
        heading: '5. Disclaimer',
        body: 'To the maximum extent permitted by applicable law, we exclude all representations, warranties and conditions relating to our website and the use of this website.',
      },
    ],
    metaTitle: 'Terms and Conditions | Property Spot Homes',
    metaDescription:
      'Terms and conditions governing the use of the Property Spot Homes real estate platform.',
  },
  disclaimer: {
    slug: 'disclaimer',
    title: 'Disclaimer',
    lastUpdated: 'September 2026',
    status: 'Published',
    intro:
      'The information contained on the Property Spot Homes website (the "Service") is for general information purposes only.',
    sections: [
      {
        id: 'no-warranties',
        heading: 'No Warranties',
        body: 'Property Spot Homes assumes no responsibility for errors or omissions in the contents of the Service. In no event shall Property Spot Homes be liable for any special, direct, indirect, consequential, or incidental damages or any damages whatsoever, whether in an action of contract, negligence or other tort, arising out of or in connection with the use of the Service or the contents of the Service.',
      },
      {
        id: 'property-info',
        heading: 'Property Information',
        body: 'All property prices, layouts, dimensions, amenities, and other details provided on this platform are subject to change without notice. The images and renders shown are for representation purposes only and may not reflect the exact actual property.\n\nUsers must verify RERA registration numbers and project details from the official MahaRERA website before making any financial commitments. Property Spot Homes Private Limited MahaRERA Registration No: A041242604001.',
      },
      {
        id: 'external-links',
        heading: 'External Links',
        body: 'The Property Spot Homes website may contain links to external websites that are not provided or maintained by or in any way affiliated with Property Spot Homes. Please note that Property Spot Homes does not guarantee the accuracy, relevance, timeliness, or completeness of any information on these external websites.',
      },
    ],
    metaTitle: 'Legal Disclaimer | Property Spot Homes',
    metaDescription:
      'Legal disclaimer and RERA verification notice for Property Spot Homes.',
  },
  'cookie-policy': {
    slug: 'cookie-policy',
    title: 'Cookie Policy',
    lastUpdated: 'December 2026',
    status: 'Published',
    intro:
      'This Cookie Policy explains how Property Spot Homes ("we", "us", and "our") uses cookies and similar technologies to recognize you when you visit our website at propertyspothomes.com.',
    sections: [
      {
        id: 'what-are-cookies',
        heading: 'What are cookies?',
        body: 'Cookies are small data files that are placed on your computer or mobile device when you visit a website. Cookies are widely used by website owners in order to make their websites work, or to work more efficiently, as well as to provide reporting information.',
      },
      {
        id: 'why-use-cookies',
        heading: 'Why do we use cookies?',
        body: 'We use first-party and third-party cookies for several reasons. Some cookies are required for technical reasons (such as Supabase authentication sessions) in order for our website to operate, and we refer to these as "essential" or "strictly necessary" cookies.\n\nWe also use Google Analytics 4 (GA4) cookies to measure page traffic and enquiry interactions (such as WhatsApp, call, and form clicks) so we can improve your property discovery experience.',
      },
      {
        id: 'control-cookies',
        heading: 'How can I control cookies?',
        body: 'You have the right to decide whether to accept or reject cookies. You can exercise your cookie rights by setting your preferences in your browser. If you choose to reject cookies, you may still use our website though your access to some functionality and areas of our website may be restricted.',
      },
    ],
    metaTitle: 'Cookie Policy | Property Spot Homes',
    metaDescription:
      'Learn how Property Spot Homes uses cookies and how you can manage your cookie preferences.',
  },
};

export function interpolateLocalityTokens(
  template: string,
  vars: {
    locality: string;
    region?: string;
    avgPrice?: string | number;
    config?: string;
  }
): string {
  return template
    .replace(/\{locality\}/g, vars.locality)
    .replace(/\{region\}/g, vars.region ?? '')
    .replace(/\{avgPrice\}/g, String(vars.avgPrice ?? ''))
    .replace(/\{config\}/g, vars.config ?? '');
}
