export type DirectorBioBlock =
  | { p: string }
  | { list: readonly string[] };

export interface DirectorProfile {
  slug: string;
  name: string;
  designation: string;
  photo: string | null;
  bio: readonly DirectorBioBlock[];
  expertiseHeading: string;
  expertise: readonly string[];
}

export interface DirectorsDirectoryData {
  taglineHeading: string;
  directors: readonly DirectorProfile[];
}

export const DIRECTORS_DATA: DirectorsDirectoryData = {
  taglineHeading:
    'Four Leaders. Diverse Expertise. One Vision – Transforming Real Estate Through Trust, Transparency & Excellence.',
  directors: [
    {
      slug: 'pravesh-dubey',
      name: 'Pravesh Dubey',
      designation: 'Director – Business Development & Strategic Relationships',
      photo: null,
      bio: [
        {
          p: 'Pravesh Dubey is an entrepreneur and business professional with diverse experience across banking, technology, e-commerce and real estate. He holds a Bachelor of Science in Information Technology (B.Sc. IT) and brings a strong combination of business development capabilities, entrepreneurial vision and relationship management.',
        },
        {
          p: 'He began his professional career with HDFC Bank, gaining two years of experience in the banking and financial services sector. He subsequently worked with Antraweb Technology, contributing to software testing assignments for clients across India.',
        },
        {
          p: 'In 2018, he ventured into entrepreneurship through the Government e-Marketplace (GeM), establishing a business catering to the supply of various materials and products across India.',
        },
        {
          p: 'In 2021, he further expanded his entrepreneurial journey by entering the real estate sector and establishing a Channel Partner business.',
        },
        {
          p: "At Property Spot Homes Private Limited, Pravesh focuses on business development, strategic relationships, channel partner engagement and market expansion. His vision is to build strong business associations, explore new growth opportunities and strengthen the company's presence in the real estate industry.",
        },
      ],
      expertiseHeading: 'Core Expertise',
      expertise: [
        'Business Development & Strategic Growth',
        'Strategic Relationship Management',
        'Channel Partner Engagement',
        'Sales & Market Development',
        'Business Expansion',
        'Stakeholder Management',
      ],
    },
    {
      slug: 'vijay-jha',
      name: 'Vijay Jha',
      designation: 'Director – Sales Operations & Strategic Growth',
      photo: null,
      bio: [
        {
          p: 'Vijay Jha is an entrepreneur and business professional with experience spanning banking, technology, e-commerce and real estate. He holds a Bachelor of Science in Information Technology (B.Sc. IT), combining his technical educational background with practical business and operational experience.',
        },
        {
          p: 'He started his professional career with HDFC Bank, where he gained two years of experience in banking and financial services. He subsequently worked with Antraweb Technology, contributing to software testing assignments for clients across India.',
        },
        {
          p: 'In 2018, Vijay ventured into entrepreneurship by establishing a business on the Government e-Marketplace (GeM), supplying a wide range of materials and products to customers across India.',
        },
        {
          p: 'Continuing his entrepreneurial journey, he entered the real estate industry in 2021 by establishing a Channel Partner business.',
        },
        {
          p: "At Property Spot Homes Private Limited, Vijay focuses on strategic direction, sales operations, business performance and relationship management. His approach centres on strengthening sales processes, improving operational efficiency, developing strategic partnerships and supporting the company's long-term growth objectives.",
        },
      ],
      expertiseHeading: 'Core Expertise',
      expertise: [
        'Sales Management & Operations',
        'Business Development',
        'Strategic Partnerships',
        'Customer Relationship Management',
        'Sales Performance & Growth Initiatives',
        'Operational Excellence',
      ],
    },
    {
      slug: 'darshan-tiwari',
      name: 'Darshan Tiwari',
      designation: 'Director – Digital Marketing, Technology & Lead Generation',
      photo: null,
      bio: [
        {
          p: 'Darshan Tiwari is a technology-driven entrepreneur and digital marketing professional with expertise in lead generation, digital strategies and technology. With an academic background in Information Technology and a diverse professional journey, he brings a blend of technical knowledge, digital innovation and entrepreneurial vision to Property Spot Homes Private Limited.',
        },
        {
          p: 'He holds a Bachelor of Science in Information Technology (B.Sc. IT) and began his professional journey in the technology domain as an Ethical Hacker with X1X Group, gaining exposure to cybersecurity and technology-related practices.',
        },
        {
          p: 'He has also established himself as a Digital Influencer, developing an understanding of digital platforms, online engagement and audience reach.',
        },
        {
          p: 'Since 2016, Darshan has been pursuing his entrepreneurial journey, specialising in Lead Generation and Digital Marketing. Over the years, he has developed expertise in generating business opportunities through digital channels, online marketing strategies and customer acquisition initiatives.',
        },
        {
          p: "At Property Spot Homes Private Limited, Darshan leads the digital growth vision, focusing on digital marketing strategies, lead generation, technology integration and online brand development. His approach combines technology and marketing to strengthen the company's digital presence, generate quality business enquiries and support sustainable business growth.",
        },
      ],
      expertiseHeading: 'Core Areas of Expertise',
      expertise: [
        'Digital Marketing & Brand Development',
        'Real Estate Lead Generation',
        'Digital Strategy & Customer Acquisition',
        'Ethical Hacking & Technology',
        'Social Media & Digital Influence',
        'Online Marketing & Business Growth',
      ],
    },
    {
      slug: 'mithilesh-kumar',
      name: 'Mithilesh Kumar',
      designation: 'Director – Sales Strategy & Business Development',
      photo: null,
      bio: [
        {
          p: 'Mithilesh Kumar is an accomplished real-estate professional and business strategist with extensive experience across the Indian real-estate industry. With a strong academic foundation in Finance and Marketing and a career spanning leading real-estate developers, he brings deep industry knowledge, strategic thinking and business leadership to Property Spot Homes Private Limited.',
        },
        {
          p: 'He holds an MBA in Finance & Marketing and has built a diverse professional career across real estate and the education sector.',
        },
        {
          p: "His professional journey began with Ahuja Developers in Delhi NCR, followed by experience in the education sector with Extramarks.com. He subsequently entered the Mumbai Metropolitan Region's real-estate market, working with VBHC in Palghar and Vasind, followed by Tata in Boisar.",
        },
        {
          p: 'He further strengthened his industry experience through a six-year association with Mahindra Lifespace Developers, where he gained exposure to Pan-India sales operations and channel partner development. He later worked with Shapoorji Pallonji in Virar, further expanding his understanding of the MMR real-estate market.',
        },
        {
          p: 'Throughout his career, Mithilesh has been instrumental in developing and managing multiple sales and distribution verticals, including:',
        },
        {
          list: [
            'Channel Partner (CP) Network Development',
            'Pre-Sales & Sales Management',
            'Cross-Market & Outstation Channel Partner Network',
            'NRI Sales',
            'Direct & Corporate Sales',
            'Corporate & Referral Sales',
            'Alternate Channel Partner Development',
          ],
        },
        {
          p: 'One of his significant contributions has been building and strengthening Corporate Sales and Referral Sales verticals, developing Cross-Market and Outstation Channel Partner networks, and establishing Alternate Channel Partner verticals for organisations.',
        },
        {
          p: 'At Property Spot Homes Private Limited, Mithilesh leads the overall business strategy, sales development and channel partner ecosystem. His vision is to establish a strong, scalable and performance-driven real-estate organisation built on transparency, professional relationships and ethical business practices.',
        },
        {
          p: 'With his extensive industry exposure, market understanding and ability to build business verticals from the ground up, he is focused on positioning Property Spot Homes as a trusted name in the real-estate consulting and channel partner industry.',
        },
      ],
      expertiseHeading: 'Core areas of expertise',
      expertise: [
        'Real Estate Sales Strategy & Leadership',
        'Pan-India Channel Partner Network Development',
        'Corporate & Institutional Sales',
        'NRI & Outstation Sales',
        'Referral & Alternate Channel Partner Networks',
        'Pre-Sales & Business Development',
        'Sales Team Building & Management',
        'Strategic Business Expansion',
      ],
    },
  ],
};

/**
 * Data accessors structured for future migration to a database/API or Admin CMS.
 */
export function getDirectorsDirectory(): DirectorsDirectoryData {
  return DIRECTORS_DATA;
}

export function getAllDirectors(): readonly DirectorProfile[] {
  return DIRECTORS_DATA.directors;
}

export function getDirectorBySlug(slug: string): DirectorProfile | undefined {
  return DIRECTORS_DATA.directors.find((director) => director.slug === slug);
}

export function getOtherDirectors(slug: string): readonly DirectorProfile[] {
  return DIRECTORS_DATA.directors.filter((director) => director.slug !== slug);
}

export function getDirectorInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export function getDirectorMetaDescription(
  director: DirectorProfile,
  maxLength = 155
): string {
  const firstParagraph = director.bio.find(
    (block): block is { p: string } => 'p' in block
  )?.p;
  if (!firstParagraph) return director.designation;
  if (firstParagraph.length <= maxLength) return firstParagraph;

  const sliceLimit = Math.max(1, maxLength - 1);
  const rawSlice = firstParagraph.slice(0, sliceLimit);
  const lastSpace = rawSlice.lastIndexOf(' ');
  const trimmed = (lastSpace > 0 ? rawSlice.slice(0, lastSpace) : rawSlice).replace(
    /[,;:\s]+$/,
    ''
  );
  return `${trimmed}…`;
}
