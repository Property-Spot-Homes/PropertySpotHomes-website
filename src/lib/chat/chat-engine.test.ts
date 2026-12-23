import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseChatQuery } from './query-parser.ts';
import {
  buildDeterministicPublicReply,
  filterInventoryRecords,
  formatInventoryContextForLlm,
  searchKnowledgeRecords,
  type LiveAdminOperationalSummary,
  type LiveChatDataset,
} from './retrieval.ts';
import { executeGroundedChatTurn } from './engine.ts';

const MOCK_LOCALITIES = [
  { id: 'loc-vw', name: 'Virar West', slug: 'virar-west', parent_area: 'Virar', region: 'Vasai-Virar' },
  { id: 'loc-ve', name: 'Virar East', slug: 'virar-east', parent_area: 'Virar', region: 'Vasai-Virar' },
  { id: 'loc-vasw', name: 'Vasai West', slug: 'vasai-west', parent_area: 'Vasai', region: 'Vasai-Virar' },
  { id: 'loc-vase', name: 'Vasai East', slug: 'vasai-east', parent_area: 'Vasai', region: 'Vasai-Virar' },
  { id: 'loc-ne', name: 'Naigaon East', slug: 'naigaon-east', parent_area: 'Naigaon', region: 'Vasai-Virar' },
  { id: 'loc-mr', name: 'Mira Road', slug: 'mira-road', parent_area: 'Mira Road', region: 'Western Suburbs' },
  { id: 'loc-bo', name: 'Boisar', slug: 'boisar', parent_area: 'Boisar', region: 'Palghar' },
];

const MOCK_DATASET: LiveChatDataset = {
  localities: MOCK_LOCALITIES,
  projects: [
    {
      id: 'p1',
      name: 'DEEP SKY',
      slug: 'deep-sky',
      localityName: 'Vasai East',
      localitySlug: 'vasai-east',
      category: 'Apartment',
      status: 'under_construction',
      reraNo: 'P99000010001',
      isFeatured: true,
      isPublished: true,
      developerName: 'DEEP Group',
    },
    {
      id: 'p2',
      name: 'Navkar City - Jewel of Naigaon',
      slug: 'navkar-city-jewel-of-naigaon',
      localityName: 'Naigaon East',
      localitySlug: 'naigaon-east',
      category: 'Apartment',
      status: 'under_construction',
      reraNo: 'P99000020002',
      isFeatured: false,
      isPublished: true,
      developerName: 'Navkar Homes',
    },
    {
      id: 'p3',
      name: 'Aroma Skyline',
      slug: 'aroma-skyline',
      localityName: 'Virar West',
      localitySlug: 'virar-west',
      category: 'Apartment',
      status: 'ready_to_move',
      reraNo: 'P99000030003',
      isFeatured: true,
      isPublished: true,
      developerName: 'Aroma Global LLP',
    },
  ],
  inventory: [
    {
      id: 'u1',
      title: 'DEEP SKY - 1 BHK',
      slug: 'deep-sky-1-bhk',
      listingType: 'sale',
      category: 'Apartment',
      configuration: '1 BHK',
      price: 4199000,
      priceDisplay: '₹ 41.99 Lakhs',
      carpetAreaSqft: 426,
      floor: 1,
      totalFloors: 14,
      possessionStatus: 'under_construction',
      status: 'published',
      isFeatured: true,
      reraNumber: 'P99000010001',
      localityId: 'loc-vase',
      localityName: 'Vasai East',
      localitySlug: 'vasai-east',
      parentArea: 'Vasai',
      region: 'Vasai-Virar',
      projectId: 'p1',
      projectName: 'DEEP SKY',
      projectSlug: 'deep-sky',
      developerName: 'DEEP Group',
      projectPublished: true,
      amenities: ['Lift', 'Gym'],
      description: 'Spacious 1 BHK in Vasai East.',
    },
    {
      id: 'u2',
      title: 'DEEP SKY - Retail Shop 1',
      slug: 'deep-sky-shop-1',
      listingType: 'sale',
      category: 'Shop',
      configuration: 'Shop',
      price: 6800000,
      priceDisplay: '₹ 68 Lakhs',
      carpetAreaSqft: 320,
      floor: 0,
      totalFloors: 14,
      possessionStatus: 'under_construction',
      status: 'published',
      isFeatured: false,
      reraNumber: 'P99000010001',
      localityId: 'loc-vase',
      localityName: 'Vasai East',
      localitySlug: 'vasai-east',
      parentArea: 'Vasai',
      region: 'Vasai-Virar',
      projectId: 'p1',
      projectName: 'DEEP SKY',
      projectSlug: 'deep-sky',
      developerName: 'DEEP Group',
      projectPublished: true,
      amenities: ['Frontage'],
      description: 'Ground-floor commercial shop in residential tower.',
    },
    {
      id: 'u3',
      title: 'Navkar City 1BHK Naigaon East',
      slug: 'navkar-city-1bhk-naigaon-east',
      listingType: 'sale',
      category: 'Apartment',
      configuration: '1 BHK',
      price: 3799000,
      priceDisplay: '₹ 37.99 Lakhs',
      carpetAreaSqft: 390,
      floor: 4,
      totalFloors: 14,
      possessionStatus: 'under_construction',
      status: 'published',
      isFeatured: false,
      reraNumber: 'P99000020002',
      localityId: 'loc-ne',
      localityName: 'Naigaon East',
      localitySlug: 'naigaon-east',
      parentArea: 'Naigaon',
      region: 'Vasai-Virar',
      projectId: 'p2',
      projectName: 'Navkar City - Jewel of Naigaon',
      projectSlug: 'navkar-city-jewel-of-naigaon',
      developerName: 'Navkar Homes',
      projectPublished: true,
      amenities: ['Garden'],
      description: 'Non-featured affordable 1 BHK home.',
    },
    {
      id: 'u4',
      title: 'Aroma Skyline - 2 BHK',
      slug: 'aroma-skyline-2-bhk',
      listingType: 'sale',
      category: 'Apartment',
      configuration: '2 BHK',
      price: 5800000,
      priceDisplay: '₹ 58 Lakhs',
      carpetAreaSqft: 590,
      floor: 6,
      totalFloors: 12,
      possessionStatus: 'ready_to_move',
      status: 'published',
      isFeatured: true,
      reraNumber: 'P99000030003',
      localityId: 'loc-vw',
      localityName: 'Virar West',
      localitySlug: 'virar-west',
      parentArea: 'Virar',
      region: 'Vasai-Virar',
      projectId: 'p3',
      projectName: 'Aroma Skyline',
      projectSlug: 'aroma-skyline',
      developerName: 'Aroma Global LLP',
      projectPublished: true,
      amenities: ['Swimming Pool'],
      description: 'Ready to move 2 BHK in Virar West.',
    },
    {
      id: 'u5',
      title: 'Draft Studio Vasai',
      slug: 'draft-studio-vasai',
      listingType: 'sale',
      category: 'Apartment',
      configuration: 'Studio',
      price: 2500000,
      priceDisplay: '₹ 25 Lakhs',
      carpetAreaSqft: 290,
      floor: 2,
      totalFloors: 7,
      possessionStatus: 'under_construction',
      status: 'draft',
      isFeatured: false,
      reraNumber: null,
      localityId: 'loc-vase',
      localityName: 'Vasai East',
      localitySlug: 'vasai-east',
      parentArea: 'Vasai',
      region: 'Vasai-Virar',
      projectId: 'p1',
      projectName: 'DEEP SKY',
      projectSlug: 'deep-sky',
      developerName: 'DEEP Group',
      projectPublished: true,
      amenities: [],
      description: 'Draft unit hidden from public chat.',
    },
  ],
  blogs: [
    {
      id: 'b1',
      title: 'NRI Property Buying Guide for Mumbai Western Suburbs & Palghar',
      slug: 'nri-property-buying-guide-mumbai-western-suburbs',
      category: 'NRI Buyers',
      excerpt: 'FEMA rules, NRE/NRO payments, PoA, and property management.',
      plainContent: 'Under FEMA rules NRIs and OCIs can purchase residential and commercial properties via NRE or NRO bank accounts and appoint a Power of Attorney.',
      tags: ['NRI Buyers', 'FEMA'],
      published: true,
    },
    {
      id: 'b2',
      title: 'Complete Home Loan Guide for Maharashtra Property Buyers',
      slug: 'complete-home-loan-guide-maharashtra-property-buyers',
      category: 'Home Loans',
      excerpt: 'CIBIL score, LTV, and home loan documents checklist.',
      plainContent: 'Aim for a CIBIL score of 750+ and prepare PAN, Aadhaar, salary slips, Form 16, and bank statements.',
      tags: ['Home Loans', 'EMI'],
      published: true,
    },
  ],
  faqs: [
    {
      id: 'f1',
      question: 'Are all properties verified with MahaRERA?',
      answer: 'Primary projects verify MahaRERA registration details for transparency.',
      category: 'Developers & MahaRERA',
    },
  ],
  businessInfo: {
    officeAddress:
      "Property Spot Homes Private Limited, Shop 12/13, 2nd Floor, The Midtown, Virar Nalasopara Link Road, Near St. Anne's High School, Sri Prastha Complex, Nalasopara West, Palghar - 401203",
    contactPhone: '+91 72197 65947',
    contactEmail: 'official@propertyspothomes.com',
    businessHours: 'Mon–Sun: 10:30 AM – 7:30 PM',
  },
  knownEntityNames: ['Navkar City - Jewel of Naigaon', 'Navkar Homes', 'Aroma Skyline', 'DEEP SKY', 'DEEP Group'],
};

describe('chat query-parser & full-database retrieval', () => {
  it('expands parent corridor localities like Naigaon and Virar and returns non-featured matches cleanly', () => {
    const q = parseChatQuery('Show all 1 BHK flats in Naigaon', {
      localities: MOCK_LOCALITIES,
      knownEntityNames: MOCK_DATASET.knownEntityNames,
    });
    assert.deepEqual(q.localitySlugs, ['naigaon-east']);
    assert.deepEqual(q.configurations, ['1 BHK']);

    const res = filterInventoryRecords(MOCK_DATASET.inventory, q);
    assert.equal(res.totalMatches, 1);
    assert.equal(res.nonFeaturedCount, 1);
    assert.equal(res.matches[0].slug, 'navkar-city-1bhk-naigaon-east');
  });

  it('expands Commercial category to include Shop while keeping Shop specific and filtering out drafts in public mode', () => {
    const commercialQ = parseChatQuery('Any commercial options in Vasai East?', {
      localities: MOCK_LOCALITIES,
      knownEntityNames: MOCK_DATASET.knownEntityNames,
    });
    const commercialRes = filterInventoryRecords(MOCK_DATASET.inventory, commercialQ, { isAdmin: false });
    assert.equal(commercialRes.totalMatches, 1);
    assert.equal(commercialRes.matches[0].category, 'Shop');

    const vasaiAllQ = parseChatQuery('Show all listings in Vasai', {
      localities: MOCK_LOCALITIES,
      knownEntityNames: MOCK_DATASET.knownEntityNames,
    });
    const publicVasai = filterInventoryRecords(MOCK_DATASET.inventory, vasaiAllQ, { isAdmin: false });
    assert.equal(publicVasai.totalMatches, 2); // Excludes draft Studio!
  });

  it('parses price ranges, between queries, and ready-to-move status accurately', () => {
    const q = parseChatQuery('Ready to move 2 BHK between 50 and 65 lakhs in Virar', {
      localities: MOCK_LOCALITIES,
      knownEntityNames: MOCK_DATASET.knownEntityNames,
    });
    assert.equal(q.possessionStatus, 'ready_to_move');
    assert.equal(q.minPrice, 5000000);
    assert.equal(q.maxPrice, 6500000);
    assert.deepEqual(q.localitySlugs, ['virar-west', 'virar-east']);

    const res = filterInventoryRecords(MOCK_DATASET.inventory, q);
    assert.equal(res.totalMatches, 1);
    assert.equal(res.matches[0].slug, 'aroma-skyline-2-bhk');
  });

  it('reports exact 0 matches honestly without fabricating or substituting unrelated listings', () => {
    const q = parseChatQuery('Show 1 BHK flats for rent in Virar under 15 lakhs', {
      localities: MOCK_LOCALITIES,
      knownEntityNames: MOCK_DATASET.knownEntityNames,
    });
    const res = filterInventoryRecords(MOCK_DATASET.inventory, q);
    assert.equal(res.totalMatches, 0);

    const ctx = formatInventoryContextForLlm(res, q);
    assert.ok(ctx.includes('Exact Total Matching Units: 0'));

    const reply = buildDeterministicPublicReply({
      query: q,
      inventoryResult: res,
      knowledge: { matchedBlogs: [], matchedFaqs: [] },
      businessInfo: MOCK_DATASET.businessInfo,
    });
    assert.ok(reply.includes('Total matches: **0**'));
    assert.equal(reply.includes('Aroma Skyline'), false);
  });

  it('matches blog and FAQ knowledge for NRI and Home Loan topics and handles Admin summaries', async () => {
    const knowledge = searchKnowledgeRecords({
      message: 'Can NRI buy commercial shop under FEMA rules using NRE account?',
      blogs: MOCK_DATASET.blogs,
      faqs: MOCK_DATASET.faqs,
    });
    assert.ok(knowledge.matchedBlogs.length >= 1);
    assert.equal(knowledge.matchedBlogs[0].slug, 'nri-property-buying-guide-mumbai-western-suburbs');

    const adminSummary: LiveAdminOperationalSummary = {
      enquiries: { total: 3, newLeads: 2, siteVisits: 1, contacted: 0, closed: 0, recent: [] },
      inventory: {
        totalProperties: 5,
        publishedProperties: 4,
        draftProperties: 1,
        featuredProperties: 2,
        nonFeaturedProperties: 3,
        totalProjects: 3,
        publishedProjects: 3,
        draftProjects: 0,
        featuredProjects: 2,
        nonFeaturedProjects: 1,
        localityBreakdown: [{ name: 'Vasai East', count: 3 }],
        categoryBreakdown: [{ category: 'Apartment', count: 4 }],
        configurationBreakdown: [{ config: '1 BHK', count: 2 }],
      },
      blogs: {
        total: 2,
        published: 2,
        draft: 0,
        titles: MOCK_DATASET.blogs.map((b) => ({
          title: b.title,
          slug: b.slug,
          category: b.category,
          published: b.published,
        })),
      },
    };

    const adminTurn = await executeGroundedChatTurn({
      message: 'Show non-featured properties including Navkar City',
      mode: 'admin',
      dataset: MOCK_DATASET,
      adminSummary,
      aiConfig: { accountId: '', token: '', primaryModel: '', skipAi: true },
    });
    assert.equal(adminTurn.source, 'fallback');
    assert.ok(adminTurn.reply.includes('Navkar City 1BHK Naigaon East'));

    const emiTurn = await executeGroundedChatTurn({
      message: 'What is EMI for 50 Lakhs over 240 months?',
      mode: 'admin',
      dataset: MOCK_DATASET,
      adminSummary,
      aiConfig: { accountId: '', token: '', primaryModel: '', skipAi: true },
    });
    assert.ok(emiTurn.reply.includes('₹50 L'));
    assert.ok(emiTurn.reply.includes('43,391'));
  });
});
