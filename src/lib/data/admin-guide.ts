export interface AdminGuideArticle {
  id: string;
  title: string;
  summary: string;
  steps: string[];
  notes?: string;
  adminRoute: string;
  adminRouteLabel: string;
}

export interface AdminGuideSection {
  id: string;
  category: string;
  iconKey:
    | 'book'
    | 'building'
    | 'message'
    | 'map'
    | 'users'
    | 'shield'
    | 'settings'
    | 'sparkles';
  colorClass: string;
  articles: AdminGuideArticle[];
}

export const ADMIN_GUIDE_SECTIONS: AdminGuideSection[] = [
  {
    id: 'getting-started',
    category: 'Dashboard & Overview',
    iconKey: 'book',
    colorClass: 'text-brand-orange bg-brand-orange/10',
    articles: [
      {
        id: 'dashboard-metrics',
        title: 'Understanding live Dashboard KPIs & Notification Bell',
        summary: 'Monitor real-time published units, total leads, new enquiries, open support tickets, and pending drafts.',
        steps: [
          'Open Admin Dashboard (/admin/dashboard) for live counts pulled directly from Supabase.',
          'Check the top Notification Bell for overdue leads (48h+ without status update), new enquiries, open customer support tickets, and draft projects/units/blogs.',
          'Click any alert item in the Notification Bell dropdown to jump straight to that record queue.',
        ],
        notes: 'All dashboard metrics reflect real live Supabase rows with zero simulated numbers.',
        adminRoute: '/admin/dashboard',
        adminRouteLabel: 'Open Dashboard',
      },
      {
        id: 'property-brain-copilot',
        title: 'Using Property Brain Copilot (Questions & Direct Changes)',
        summary: 'Ask live operational questions or ask Property Brain Copilot to update safe settings, statuses, and drafts on request.',
        steps: [
          'Click the floating sparkle button in the bottom-right corner of any Admin page to open Property Brain Copilot.',
          'Ask read queries like "Show today\'s lead summary", "How many non-featured units exist?", or "How do I extract Google Maps coordinates?".',
          'Request direct changes such as: "Hide the user AI chatbot", "Set support email to support@propertyspothomes.com", "Mark enquiry from <Name> as contacted", "Mark support ticket <Subject> as resolved", or "Save a draft blog post about <Topic>".',
        ],
        notes: 'Destructive deletes always stay in the UI tables to protect live data; unambiguous updates take effect immediately.',
        adminRoute: '/admin/dashboard',
        adminRouteLabel: 'Go to Dashboard',
      },
    ],
  },
  {
    id: 'projects-and-properties',
    category: 'Projects, Units & Builders',
    iconKey: 'building',
    colorClass: 'text-blue-600 bg-blue-100',
    articles: [
      {
        id: 'add-project-wizard',
        title: 'Adding or editing a Project in the 3-Step Wizard',
        summary: 'Create builder projects with shared gallery photos, MahaRERA ID, Google Maps pin, and multiple BHK / Commercial units.',
        steps: [
          'Go to Projects -> + New Project (/admin/projects/new).',
          'Step 1 (Basic & Location): Enter Project Name, Developer, Category, Locality, Status, MahaRERA number, and paste the Google Maps link. If using a short link (maps.app.goo.gl/...), click Extract Coordinates to auto-fill Latitude and Longitude.',
          'Step 2 (Media): Upload Cover Image, Interior/Exterior/Amenities gallery photos, Brochure PDF, and Video walkthrough (either upload video or paste YouTube / Instagram / Facebook / Vimeo URL).',
          'Step 3 (Configurations): Add 1/2/3 BHK rows via Quick Generate or individual Shop / Commercial units (+ Add Ground-Floor Shop for mixed-use buildings). Set Carpet Area, Price, Possession Status, and toggle Publish when ready.',
        ],
        notes: 'Leave Use Custom Media unchecked on units to automatically inherit shared project photos, brochure, and video.',
        adminRoute: '/admin/projects',
        adminRouteLabel: 'Open Projects',
      },
      {
        id: 'manage-properties',
        title: 'Managing standalone Units, Commercial Shops & Plots',
        summary: 'Edit prices, RERA details, Custom Media overrides, and publish states on individual unit listings.',
        steps: [
          'Open Properties (/admin/properties) to search, filter, or edit any unit.',
          'Supported categories: Apartment, Row House, Bungalow, Plot, Commercial, and Shop. Filtering Commercial on the public site includes mixed-use Shop units automatically.',
          'For units linked to a Project, keep "Use Custom Media" off unless that specific BHK needs its own photos, and upload per-unit Floor Plan images if applicable.',
          'Toggling Publish/Draft immediately updates the public /buy, /rent, locality pages, and the Homepage Verified Properties ("auto") counter.',
        ],
        adminRoute: '/admin/properties',
        adminRouteLabel: 'Open Properties',
      },
      {
        id: 'developers',
        title: 'Managing Builders / Developers',
        summary: 'Add developer profiles, logos, established years, and official websites linked to projects.',
        steps: [
          'Open Developers (/admin/developers) via the Projects section or Admin pages.',
          'Add or update builder name, logo upload, established year, and publish flag.',
        ],
        adminRoute: '/admin/developers',
        adminRouteLabel: 'Open Developers',
      },
    ],
  },
  {
    id: 'localities-and-seo',
    category: 'Localities & Programmatic SEO',
    iconKey: 'map',
    colorClass: 'text-purple-600 bg-purple-100',
    articles: [
      {
        id: 'manage-localities',
        title: 'Adding Localities, Corridor Grouping & Average Prices',
        summary: 'Control Parent Area corridors (e.g. Virar, Vasai, Nalasopara), cover images, map centers, and live avg_price_sqft.',
        steps: [
          'Open Localities (/admin/localities) to add or edit localities.',
          'Set Parent Area so East/West sub-localities group together cleanly in search and chatbot corridor queries (for example Virar East + Virar West -> Virar).',
          'Upload a clean Cover Image and verify Center Latitude/Longitude so any listing in that locality without an exact pin can still show the neighborhood map.',
        ],
        notes: 'Public Avg. Price/sq.ft is computed dynamically from live published sale listings (0 when none exist so zero sample numbers are shown).',
        adminRoute: '/admin/localities',
        adminRouteLabel: 'Open Localities',
      },
      {
        id: 'locality-seo-templates',
        title: 'Customizing Locality SEO Templates (/properties-in-[slug])',
        summary: 'Update dynamic meta titles, descriptions, and localized FAQs across all 29+ corridor pages.',
        steps: [
          'Open Pages -> Locality SEO Pages (/admin/pages/locality-seo).',
          'Use tokens {locality}, {region}, {avgPrice}, and {config} inside templates and FAQs; missing metrics fall back cleanly without exposing broken placeholders.',
          'Click Save Templates to revalidate /properties-in-* and BHK landing pages.',
        ],
        adminRoute: '/admin/pages/locality-seo',
        adminRouteLabel: 'Edit Locality SEO',
      },
    ],
  },
  {
    id: 'leads-support-users',
    category: 'Leads CRM, Support Tickets & Users',
    iconKey: 'message',
    colorClass: 'text-green-600 bg-green-100',
    articles: [
      {
        id: 'manage-enquiries',
        title: 'Managing Buyer Enquiries & Exporting Leads CSV',
        summary: 'Track incoming property, project, and contact form leads, schedule site visits, and export filtered CSVs.',
        steps: [
          'Open Enquiries (/admin/enquiries) to view all leads sorted newest-first.',
          'Filter by status (New, Contacted, Site Visit Scheduled, Closed, Spam) or search by name, mobile, email, or property.',
          'Update each lead status directly from the dropdown as advisors follow up, or click Export CSV for CRM/spreadsheet backup.',
        ],
        adminRoute: '/admin/enquiries',
        adminRouteLabel: 'Open Enquiries',
      },
      {
        id: 'manage-support-tickets',
        title: 'Viewing & Resolving User Support Tickets',
        summary: 'Review tickets submitted from the public /support page, reply from support@propertyspothomes.com, and track statuses.',
        steps: [
          'Open Admin Profile Dropdown -> Support Tickets (/admin/support) to view all user-submitted tickets.',
          'Filter by Open, In Progress, Resolved, or Closed, or search by user email/subject.',
          'Click Reply to email the customer directly, then update the ticket Status and Priority.',
        ],
        notes: 'Customers submit tickets from /support (which opens directly from the User Navbar and /profile Support link).',
        adminRoute: '/admin/support',
        adminRouteLabel: 'View Tickets Queue',
      },
      {
        id: 'users-directory',
        title: 'Inspecting Registered Users & Verification Status',
        summary: 'Search buyer accounts, registered phone numbers, email confirmation states, and admin roles.',
        steps: [
          'Open Users (/admin/users) to inspect registered Supabase Auth accounts.',
          'View full name, email, normalized mobile number collected at signup, email confirmation badge, and Admin role tags.',
        ],
        adminRoute: '/admin/users',
        adminRouteLabel: 'Open Users',
      },
    ],
  },
  {
    id: 'cms-pages-and-insights',
    category: 'CMS Pages, Price Insights & Blog',
    iconKey: 'settings',
    colorClass: 'text-indigo-600 bg-indigo-100',
    articles: [
      {
        id: 'pages-cms-and-bot-toggle',
        title: 'Controlling User AI Bot Visibility & Editing Public Pages',
        summary: 'Toggle the public/user-side AI chatbot ON/OFF and edit Homepage, About Us, Contact, Careers, Social Media, and Legal copy.',
        steps: [
          'Open Pages (/admin/pages). Use the top User Website AI Chatbot switch to show or hide the floating AI bot on public and buyer pages while keeping Property Brain Copilot active here in Admin.',
          'Click Edit on Homepage (/admin/pages/homepage) to configure Hero Title, Banner, Verified Properties ("auto" or manual), Corridor Localities ("23+"), Featured Projects, and Price Guide section visibility.',
          'Click Edit on About Us (/admin/pages/about), Contact (/admin/pages/contact), Careers (/admin/pages/careers — view job applicants & R2 resumes), Social Media (/admin/pages/social-media), or Legal (/admin/pages/legal).',
        ],
        adminRoute: '/admin/pages',
        adminRouteLabel: 'Open Pages Management',
      },
      {
        id: 'price-insights-control',
        title: 'Price Insights Visibility Toggle & Market Data Adapter',
        summary: 'Keep Price Insights hidden until real IGR / Ready Reckoner data is imported or connected via API.',
        steps: [
          'Open Pages -> Property Price Insights (/admin/pages/insights) to toggle public visibility ON/OFF.',
          'Open Insights Market Data & CSV (/admin/pages/insights/data) to switch between Disabled (safe mode), Excel/CSV Upload, or External API Provider mode.',
          'Any row flagged as sample data stays hidden publicly to prevent displaying unauthorized estimates.',
        ],
        adminRoute: '/admin/pages/insights',
        adminRouteLabel: 'Open Insights Controls',
      },
      {
        id: 'blog-management',
        title: 'Publishing Blog Guides (Automatically Feeds User & Admin AI)',
        summary: 'Create, preview, publish, or draft regional property guides in /admin/blog.',
        steps: [
          'Open Blog (/admin/blog) to view all 12+ articles or click + New Article.',
          'Add Title, Category, Cover Image upload, Excerpt, Read Time, and sanitized HTML Body.',
          'Published articles appear immediately on /blog and feed both the public site and Property Brain Copilot knowledge retrieval.',
        ],
        adminRoute: '/admin/blog',
        adminRouteLabel: 'Open Blog Admin',
      },
    ],
  },
  {
    id: 'settings-and-security',
    category: 'Site Settings, FAQs & Security',
    iconKey: 'shield',
    colorClass: 'text-amber-600 bg-amber-100',
    articles: [
      {
        id: 'site-settings-faqs',
        title: 'Updating Business Phone, Support Email, FAQs & Footer Links',
        summary: 'Manage +91 72197 65947, official@propertyspothomes.com, support@propertyspothomes.com, AI greeting, Footer menu, and 27 FAQs.',
        steps: [
          'Open Profile Dropdown -> Settings (/admin/site-settings).',
          'Update Contact Phone (+91 72197 65947), Primary Business Email (official@propertyspothomes.com), Customer Support Email (support@propertyspothomes.com), Physical Office Address, and Business Hours (Mon–Sun: 10:30 AM – 7:30 PM).',
          'Manage the User AI Chatbot visibility switch and welcome greeting, toggle Footer Company menu links, and add/edit FAQs across the 7 Help Center categories.',
        ],
        adminRoute: '/admin/site-settings',
        adminRouteLabel: 'Open Site Settings',
      },
      {
        id: 'admin-profile-security',
        title: 'Changing Your Admin Password & Role-Based Security',
        summary: 'Update admin account profile, avatar, and password securely.',
        steps: [
          'Open Profile Dropdown -> My Profile (/admin/profile) to update your display name, mobile number, R2 avatar, or set a new password.',
          'Only users present in Supabase admin_users (owner / editor / admin) can access /admin/* routes, /api/admin/* APIs, or Property Brain Copilot.',
          'If an admin changes password or forgets it, use Forgot Password on login -> /auth/reset-password (ensure https://propertyspothomes.com/auth/reset-password is allow-listed in Supabase URL Configuration).',
        ],
        adminRoute: '/admin/profile',
        adminRouteLabel: 'Open My Profile',
      },
    ],
  },
];

export function searchAdminGuide(query: string): AdminGuideSection[] {
  const q = query.trim().toLowerCase();
  if (!q) return ADMIN_GUIDE_SECTIONS;

  return ADMIN_GUIDE_SECTIONS.map((section) => {
    const categoryMatches = section.category.toLowerCase().includes(q);
    if (categoryMatches) return section;

    const matchingArticles = section.articles.filter(
      (art) =>
        art.title.toLowerCase().includes(q) ||
        art.summary.toLowerCase().includes(q) ||
        art.steps.some((s) => s.toLowerCase().includes(q)) ||
        (art.notes && art.notes.toLowerCase().includes(q)) ||
        art.adminRoute.toLowerCase().includes(q)
    );
    return { ...section, articles: matchingArticles };
  }).filter((section) => section.articles.length > 0);
}

export function formatAdminGuideForCopilot(): string {
  return ADMIN_GUIDE_SECTIONS.map((section) => {
    const articleBlocks = section.articles
      .map(
        (a) =>
          `  - **${a.title}** ([${a.adminRouteLabel}](${a.adminRoute})): ${a.summary} Steps: ${a.steps.join(' ')}${a.notes ? ` Note: ${a.notes}` : ''}`
      )
      .join('\n');
    return `• **${section.category}**:\n${articleBlocks}`;
  }).join('\n');
}
