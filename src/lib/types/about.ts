// TypeScript Definitions for About Us page
import { GROWTH_SECTION_SUBTITLE, formatGrowthNumber, getGrowthRowByFy } from '@/lib/data/growth';
import { DIRECTORS_DATA } from '@/lib/data/directors';

const FY_26_27_ROW = getGrowthRowByFy('FY 26-27');
const FY_26_27_DESC = FY_26_27_ROW
  ? `Currently serving ${FY_26_27_ROW.locationsServed.join(', ')} with ${formatGrowthNumber(FY_26_27_ROW.employees)} employees and ${formatGrowthNumber(FY_26_27_ROW.propertiesEnrolled)} properties enrolled.`
  : '';

export interface AboutHeroContent {
  badge: string;
  title: string;
  titleHighlight: string;
  subtitle: string;
  bannerImage: string;
}

export interface AboutIntroContent {
  title: string;
  p1: string;
  p2: string;
  p3: string;
  image: string;
}

export interface AboutServiceItem {
  id: string;
  title: string;
  desc: string;
  icon: string;
  color: string;
}

export interface AboutWhatWeDoContent {
  title: string;
  subtitle: string;
  items: AboutServiceItem[];
}

export interface AboutApproachStep {
  step: string;
  title: string;
  desc: string;
}

export interface AboutApproachContent {
  title: string;
  subtitle: string;
  steps: AboutApproachStep[];
}

export interface AboutWhyChooseItem {
  title: string;
  desc: string;
}

export interface AboutWhyChooseContent {
  title: string;
  features: AboutWhyChooseItem[];
}

export interface AboutAudienceSegment {
  badge: string;
  title: string;
  desc: string;
  points: string[];
  image: string;
  ctaText: string;
  ctaLink: string;
}

export interface AboutAudiencesContent {
  homebuyers: AboutAudienceSegment;
  investors: AboutAudienceSegment;
  developers: AboutAudienceSegment;
}

export interface AboutMilestoneItem {
  year: string;
  title: string;
  description: string;
  icon: string;
  fy?: string;
}

export interface AboutJourneyContent {
  title: string;
  subtitle: string;
  milestones: AboutMilestoneItem[];
}

export interface AboutSalesDataItem {
  year: string;
  propertiesSold: number;
  revenue: string;
}

export interface AboutSalesPerformanceContent {
  title: string;
  subtitle: string;
  totalSold: string;
  salesData: AboutSalesDataItem[];
}

export interface AboutValueItem {
  title: string;
  desc: string;
  icon: string;
}

export interface AboutVisionMissionContent {
  visionTitle: string;
  visionDesc: string;
  missionTitle: string;
  missionPoints: string[];
  valuesTitle: string;
  values: AboutValueItem[];
}

export interface AboutTeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  image: string;
}

export interface AboutLeadershipContent {
  title: string;
  subtitle: string;
  members: AboutTeamMember[];
}

export interface AboutGalleryImage {
  id: string;
  src: string;
  alt: string;
}

export interface AboutGalleryContent {
  title: string;
  subtitle: string;
  images: AboutGalleryImage[];
}

export interface AboutFooterCtaContent {
  headline: string;
  subtitle: string;
  boxTitle: string;
  primaryCtaText: string;
  primaryCtaLink: string;
  secondaryCtaText: string;
  secondaryCtaLink: string;
  brandTagline: string;
}

export interface AboutPageData {
  hero: AboutHeroContent;
  intro: AboutIntroContent;
  whatWeDo: AboutWhatWeDoContent;
  approach: AboutApproachContent;
  whyChoose: AboutWhyChooseContent;
  audiences: AboutAudiencesContent;
  journey: AboutJourneyContent;
  salesPerformance: AboutSalesPerformanceContent;
  visionMission: AboutVisionMissionContent;
  leadership: AboutLeadershipContent;
  gallery: AboutGalleryContent;
  footerCta: AboutFooterCtaContent;
}

export const DEFAULT_ABOUT_DATA: AboutPageData = {
  hero: {
    badge: 'About Property Spot Homes',
    title: 'Property Spot Homes',
    titleHighlight: 'The Brand Never Change',
    subtitle: 'At Property Spot Homes Private Limited, we believe that real estate is more than just buying, selling or investing in property — it is about making decisions that shape your future.',
    bannerImage: '/banner.png',
  },
  intro: {
    title: 'Who We Are',
    p1: 'We are a professional real estate advisory firm focused on helping homebuyers, investors, and developers navigate the real estate market with greater confidence, clarity, and transparency.',
    p2: 'With a strong understanding of the Mumbai real estate market, our team works closely with customers to understand their requirements, identify suitable opportunities and provide end-to-end support throughout their property journey.',
    p3: 'Property Spot Homes was built with a simple objective — to make real estate transactions more transparent, professional and customer-centric. Finding the right property, understanding pricing, evaluating a project and completing the transaction can often be challenging. Our role is to simplify this process.',
    image: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1000&q=80',
  },
  whatWeDo: {
    title: 'What We Do',
    subtitle: 'Comprehensive real estate services tailored for every market participant.',
    items: [
      { id: '1', title: 'Real Estate Advisory', desc: 'We help customers identify properties based on their requirements, budget, location preferences and investment objectives.', icon: 'Search', color: 'blue' },
      { id: '2', title: 'Residential Sales', desc: 'Whether you are looking for your first home, an upgrade for your family or an investment, we assist you in exploring suitable opportunities.', icon: 'Home', color: 'emerald' },
      { id: '3', title: 'Investment Advisory', desc: 'We help investors evaluate opportunities considering location, project positioning, connectivity, and development potential.', icon: 'TrendingUp', color: 'purple' },
      { id: '4', title: 'Project Sales', desc: 'We work with reputed developers to create an efficient ecosystem connecting quality projects with the right customers.', icon: 'Building', color: 'orange' },
    ],
  },
  approach: {
    title: 'Our Approach',
    subtitle: 'We follow a customer-first approach at every stage of the property journey.',
    steps: [
      { step: '1', title: 'Understand', desc: 'We begin by understanding your requirements, priorities, budget and objectives.' },
      { step: '2', title: 'Advise', desc: 'We present relevant options and explain the important aspects of each opportunity.' },
      { step: '3', title: 'Connect', desc: 'We facilitate clear communication between customers, developers and stakeholders.' },
      { step: '4', title: 'Deliver', desc: 'Our team remains involved through the entire sales process to ensure a smooth experience.' },
    ],
  },
  whyChoose: {
    title: 'Why Choose Property Spot Homes?',
    features: [
      { title: 'Customer First', desc: 'Your requirement comes first. We focus on understanding your needs rather than simply presenting properties.' },
      { title: 'Market Knowledge', desc: 'We continuously track real estate opportunities, projects, locations and market developments to provide relevant info.' },
      { title: 'Transparent Communication', desc: 'We believe in clear communication about project details, pricing, processes and documentation.' },
      { title: 'Strong Developer Network', desc: 'Our relationships allow us to provide customers access to a diverse range of real estate opportunities.' },
      { title: 'Professional Sales Team', desc: 'Our experienced professionals focus on providing timely responses, site-visit assistance and transaction support.' },
      { title: 'Long-Term Relationships', desc: 'A transaction is not the end. We aim to build lasting relationships with customers, developers and channel partners.' },
    ],
  },
  audiences: {
    homebuyers: {
      badge: 'For Homebuyers',
      title: 'Simplifying Your Property Journey',
      desc: 'Buying a home is one of the most important financial decisions a family makes. We guide you with complete pricing transparency, skilled builder negotiation, and end-to-end home loan support.',
      points: [
        'Identify Locations & Projects',
        'Compare Property Options & Specifications',
        'Coordinate Site Visits',
        'Pricing & RERA Transparency',
        'Offer & Terms Negotiation',
        'Home Loan Assistance (SBI / HDFC / Banks)',
      ],
      image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
      ctaText: 'Start Your Search',
      ctaLink: '/buy',
    },
    investors: {
      badge: 'For Investors',
      title: 'Investment Advisory & Property Management',
      desc: 'Real estate investment requires both sharp entry evaluation and dependable post-handover property management. We support investors across yield analysis, tenant onboarding, and ongoing asset care.',
      points: [
        'Location, Connectivity & Entry Price Analysis',
        'Market Positioning & Future Potential',
        'End-to-End Property Management',
        'Tenant Screening & Onboarding',
        'Rental Agreements & Compliance Support',
        'Rent Tracking & Periodic Inspections',
      ],
      image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80',
      ctaText: 'Explore Opportunities',
      ctaLink: '/buy',
    },
    developers: {
      badge: 'For Developers',
      title: 'Strategic Sales Ecosystem',
      desc: 'We work as a strategic sales and channel partner, supporting projects with an integrated ecosystem covering CRM pipeline tracking, finance documentation, structured collections, and buyer bank loans.',
      points: [
        'Lead Generation & Channel Partner Activation',
        'Digital & Offline Marketing',
        'CRM Lead & Pipeline Management',
        'Site-Visit Management & Sales Conversion',
        'Finance & Milestone Documentation',
        'Structured Payment Collection & Loan Desk',
      ],
      image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
      ctaText: 'Partner With Us',
      ctaLink: '/contact',
    },
  },
  journey: {
    title: 'Our Journey',
    subtitle: 'From a small office in Vasai to a leading real estate platform, here is how we grew over the years.',
    milestones: [
      { year: '2018', title: 'Company Founded', description: 'Property Spot Homes started with a small team in Vasai, aiming to bring transparency to local real estate.', icon: 'Flag' },
      { year: '2020', title: 'Digital Expansion', description: 'Launched our first online portal, helping customers discover properties during the lockdown safely.', icon: 'Rocket' },
      { year: '2023', title: 'Palghar Expansion', description: 'Expanded our operations to the Palghar district.', icon: 'Map', fy: 'FY 23-24' },
      { year: '2025', title: 'Zero Brokerage Model', description: 'Pioneered the zero-brokerage primary sales model in the Western Suburbs.', icon: 'Target', fy: 'FY 25-26' },
      { year: '2026', title: 'Current Growth', description: FY_26_27_DESC, icon: 'TrendingUp', fy: 'FY 26-27' },
    ],
  },
  salesPerformance: {
    title: 'Sales Performance & Growth',
    subtitle: GROWTH_SECTION_SUBTITLE,
    totalSold: '',
    salesData: [],
  },
  visionMission: {
    visionTitle: 'Our Vision',
    visionDesc: 'To become a trusted and professionally driven real estate advisory firm, recognized for transparency, customer service and long-term relationships.',
    missionTitle: 'Our Mission',
    missionPoints: [
      'Simplify the real estate buying experience',
      'Provide customers with relevant property opportunities',
      'Maintain professionalism and transparency in every transaction',
      'Create long-term value for customers and business partners',
    ],
    valuesTitle: 'Our Values',
    values: [
      { title: 'Integrity', desc: 'Doing business with honesty and transparency.', icon: 'Shield' },
      { title: 'Customer Centricity', desc: 'Putting customer requirements at the center.', icon: 'Users' },
      { title: 'Professionalism', desc: 'Every interaction reflects accountability.', icon: 'Briefcase' },
      { title: 'Collaboration', desc: 'Working closely to achieve common goals.', icon: 'Handshake' },
      { title: 'Continuous Growth', desc: 'Improving processes, technology, and people.', icon: 'Rocket' },
    ],
  },
  leadership: {
    title: 'Our Leadership Team',
    subtitle: DIRECTORS_DATA.taglineHeading,
    members: [],
  },
  gallery: {
    title: 'Life at Property Spot Homes',
    subtitle: 'A glimpse into our culture, team events, and the people behind the success.',
    images: [
      { id: '1', src: '/life%20at%20property%20spot%20image/20250825_135423.jpg', alt: 'Team at Property Spot Homes' },
      { id: '2', src: '/life%20at%20property%20spot%20image/20260302_202929.jpg', alt: 'Office Culture' },
      { id: '3', src: '/life%20at%20property%20spot%20image/20260308_193952.jpg', alt: 'Team Discussion' },
      { id: '4', src: '/life%20at%20property%20spot%20image/20251225_194916.jpg', alt: 'Site Visit' },
      { id: '5', src: '/life%20at%20property%20spot%20image/20251222_221058.jpg', alt: 'Team Meeting' },
      { id: '6', src: '/life%20at%20property%20spot%20image/20251210_225626.jpg', alt: 'Celebration' },
      { id: '7', src: '/life%20at%20property%20spot%20image/20260402_131747.jpg', alt: 'Community Event' },
    ],
  },
  footerCta: {
    headline: 'Building Relationships. Creating Opportunities. Shaping Futures.',
    subtitle: 'At Property Spot Homes, we are not just helping people find properties. We are helping families find homes, investors discover opportunities, and developers reach customers.',
    boxTitle: "Let's Find the Right Property Opportunity for You",
    primaryCtaText: 'Explore Properties',
    primaryCtaLink: '/buy',
    secondaryCtaText: 'Contact Our Team',
    secondaryCtaLink: '/contact',
    brandTagline: 'Property Spot Homes Private Limited\nYour trusted real estate partner.',
  },
};
