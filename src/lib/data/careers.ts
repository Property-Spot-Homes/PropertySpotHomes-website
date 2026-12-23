export interface CareerJob {
  id: string;
  title: string;
  department: string;
  type: 'Full-time' | 'Part-time' | 'Contract' | 'Internship';
  location: string;
  experience: string;
  salary: string;
  description: string;
  requirements?: string[];
  status: string;
  posted_at: string;
}

const OFFICIAL_CAREERS_OFFICE_ADDRESS =
  "Property Spot Homes Private Limited, Shop 12/13, 2nd Floor, The Midtown, Virar Nalasopara Link Road, Near St. Anne's High School, Sri Prastha Complex, Nalasopara West, Palghar - 401203";

export const MOCK_JOBS: CareerJob[] = [
  {
    id: 'official-senior-sales-executive',
    title: 'Senior Sales Executive',
    department: 'Sales',
    type: 'Full-time',
    location: 'Nalasopara West, Palghar',
    experience: '1–3 years (Freshers with excellent sales skills may also apply)',
    salary: 'Based on interview and experience + Attractive sales incentives',
    description:
      'Job Description\nWe are looking for an experienced and target-oriented Senior Sales Executive to join our real estate team. The candidate will be responsible for generating leads, handling clients and closing residential property deals.\n\nRoles & Responsibilities\n• Generate leads through online and offline channels.\n• Handle property buyers and sellers.\n• Understand clients\' requirements and suggest suitable properties.\n• Arrange property site visits.\n• Follow up with potential customers.\n• Negotiate deals and close property sales.\n• Achieve monthly sales targets.\n• Maintain good relationships with clients.\n• Coordinate with the marketing team.\n\nSalary & Benefits\n• Salary: Based on interview and experience.\n• Attractive sales incentives.\n• Performance-based growth opportunities.\n• Professional working environment.\n\nHow to Apply\nClick View Details & Submit Application below, or share your updated resume via WhatsApp (+91 72197 65947) or Email (official@propertyspothomes.com).\nOffice: ' +
      OFFICIAL_CAREERS_OFFICE_ADDRESS,
    requirements: [
      'Minimum 1–3 years of real estate sales experience preferred',
      'Good communication and convincing skills',
      'Knowledge of Mumbai, Vasai, Virar, Nalasopara and Palghar property markets preferred',
      'Ability to achieve sales targets',
      'Smart, confident and professional personality',
      'Freshers with excellent sales skills may also apply',
    ],
    status: 'open',
    posted_at: '2026-12-20',
  },
  {
    id: 'official-marketing-executive',
    title: 'Marketing Executive',
    department: 'Marketing',
    type: 'Full-time',
    location: 'Nalasopara West, Palghar',
    experience: '1–2 years (Freshers with relevant skills can also apply)',
    salary: 'Based on interview and experience + Performance-based incentives',
    description:
      'Job Description\nWe are looking for a creative and energetic Marketing Executive to promote our real estate projects and properties through digital and offline marketing channels.\n\nRoles & Responsibilities\n• Manage social media marketing activities.\n• Promote properties on Instagram, Facebook, YouTube and LinkedIn.\n• Generate genuine property buyer leads.\n• Create marketing campaigns for residential properties.\n• Coordinate with the sales team for lead conversion.\n• Plan and execute digital marketing strategies.\n• Manage property promotions, advertisements and campaigns.\n• Monitor marketing performance and lead generation.\n• Assist in creating property reels, posts and promotional content.\n\nSalary & Benefits\n• Salary: Based on interview and experience.\n• Performance-based incentives.\n• Career growth opportunities.\n• Opportunity to work in the real estate industry.\n\nHow to Apply\nClick View Details & Submit Application below, or share your updated resume via WhatsApp (+91 72197 65947) or Email (official@propertyspothomes.com).\nOffice: ' +
      OFFICIAL_CAREERS_OFFICE_ADDRESS,
    requirements: [
      '1–2 years of marketing experience preferred',
      'Knowledge of Instagram, Facebook and YouTube',
      'Basic knowledge of digital marketing and SEO',
      'Good communication and creative skills',
      'Knowledge of Canva and video editing will be an advantage',
      'Ability to generate leads through social media',
      'Freshers with relevant skills can also apply',
    ],
    status: 'open',
    posted_at: '2026-12-20',
  },
];
