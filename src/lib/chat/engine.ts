import { formatIndianMoney } from '../utils/format-indian.ts';
import { formatAdminGuideForCopilot, searchAdminGuide } from '../data/admin-guide.ts';
import { parseChatQuery } from './query-parser.ts';
import {
  buildDeterministicPublicReply,
  buildEmiBreakdownReply,
  filterInventoryRecords,
  formatInventoryContextForLlm,
  searchKnowledgeRecords,
  type LiveAdminOperationalSummary,
  type LiveChatDataset,
} from './retrieval.ts';
import type { InventorySearchResult, ParsedInventoryQuery } from './types.ts';

export interface ChatTurnMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatAiConfig {
  accountId: string;
  token: string;
  primaryModel: string;
  fallbackModel?: string;
  skipAi?: boolean;
}

export interface ChatTurnResult {
  reply: string;
  source: 'workers_ai' | 'fallback';
  modelUsed?: string;
  parsedQuery: ParsedInventoryQuery;
  inventoryResult: InventorySearchResult;
  matchedBlogSlugs: string[];
  matchedFaqCount: number;
}

export function buildKnowledgeContextBlock(
  knowledge: ReturnType<typeof searchKnowledgeRecords>,
  dataset: LiveChatDataset
): string {
  const sections: string[] = [];

  sections.push(
    `[PROPERTY SPOT BUSINESS INFO]\n` +
      `• Office Address: ${dataset.businessInfo.officeAddress}\n` +
      `• Phone / WhatsApp: ${dataset.businessInfo.contactPhone}\n` +
      `• Email: ${dataset.businessInfo.contactEmail}\n` +
      `• Business Hours: ${dataset.businessInfo.businessHours}\n` +
      `• Service Corridors: Palghar District (Palghar, Boisar, Kelve Road, Saphale, Vaitarna), Vasai-Virar (Virar East/West, Nalasopara East/West, Vasai East/West, Naigaon East/West), and Mumbai Western Suburbs (Bhayandar, Mira Road, Dahisar, Borivali, Kandivali, Malad, Goregaon, Jogeshwari, Andheri)`
  );

  if (knowledge.matchedFaqs.length > 0) {
    sections.push(
      `[RELEVANT HELP CENTER FAQS]:\n` +
        knowledge.matchedFaqs
          .map((f, idx) => `${idx + 1}. Q: ${f.question} (${f.category})\n   A: ${f.answer}`)
          .join('\n')
    );
  }

  if (knowledge.matchedBlogs.length > 0) {
    sections.push(
      `[RELEVANT PROPERTY SPOT BLOG ARTICLES]:\n` +
        knowledge.matchedBlogs
          .map(
            (b, idx) =>
              `${idx + 1}. [${b.title}](/blog/${b.slug}) — Category: ${b.category}\n   Excerpt: ${b.excerpt}\n   Key Content: ${b.snippet}`
          )
          .join('\n\n')
    );
  }

  return sections.join('\n\n');
}

export function buildAdminOperationalContext(
  adminSummary: LiveAdminOperationalSummary,
  dataset: LiveChatDataset
): string {
  const recentLeadsText =
    adminSummary.enquiries.recent.length > 0
      ? adminSummary.enquiries.recent
          .map(
            (e) =>
              `• ${e.name} (${e.mobile || e.email || 'No contact'}) — ${e.propertyTitle || 'General Enquiry'} [Status: ${e.status}]`
          )
          .join('\n')
      : 'No enquiries recorded yet.';

  const projectLines = dataset.projects
    .map((p, idx) => {
      const units = dataset.inventory.filter((i) => i.projectId === p.id);
      const minP = units.length > 0 ? Math.min(...units.map((u) => u.price).filter((n) => n > 0)) : 0;
      const maxP = units.length > 0 ? Math.max(...units.map((u) => u.price).filter((n) => n > 0)) : 0;
      const range =
        minP > 0 ? (minP === maxP ? formatIndianMoney(minP) : `${formatIndianMoney(minP)}–${formatIndianMoney(maxP)}`) : 'N/A';
      return `${idx + 1}. ${p.name} (${p.localityName}) | Dev: ${p.developerName || 'N/A'} | ${units.length} units (${range}) | ${p.isPublished ? 'Published' : 'Draft'} | ${p.isFeatured ? 'Featured' : 'Non-Featured'}${p.reraNo ? ` | RERA: ${p.reraNo}` : ''}`;
    })
    .join('\n');

  const localityText = adminSummary.inventory.localityBreakdown
    .map((l) => `${l.name}: ${l.count}`)
    .join(', ');

  const configText = adminSummary.inventory.configurationBreakdown
    .map((c) => `${c.config}: ${c.count}`)
    .join(', ');

  const blogLines = adminSummary.blogs.titles
    .map((b) => `• ${b.title} ([/blog/${b.slug}](/blog/${b.slug})) [${b.category}] (${b.published ? 'Published' : 'Draft'})`)
    .join('\n');

  const ticketsSection = adminSummary.supportTickets
    ? `\n• Support Tickets: Total=${adminSummary.supportTickets.total}, Open=${adminSummary.supportTickets.open}, In Progress=${adminSummary.supportTickets.inProgress}, Resolved/Closed=${adminSummary.supportTickets.resolved}` +
      (adminSummary.supportTickets.recent.length > 0
        ? `\n• Recent Support Tickets:\n${adminSummary.supportTickets.recent
            .map((t) => `• "${t.subject}" by ${t.name} (${t.email}) [${t.status}, ${t.priority}] (ID: ${t.id})`)
            .join('\n')}`
        : '')
    : '';

  const settingsSection = adminSummary.siteSettings
    ? `\n• Live Site Settings: User Website AI Chatbot=${adminSummary.siteSettings.aiChatbotEnabled ? 'Visible' : 'Hidden'} | Price Insights=${adminSummary.siteSettings.insightsEnabled ? 'Enabled' : 'Hidden'} | Support Email=${adminSummary.siteSettings.supportEmail} | Business Email=${adminSummary.siteSettings.contactEmail} | Phone=${adminSummary.siteSettings.contactPhone} | Hours=${adminSummary.siteSettings.businessHours}`
    : '';

  return (
    `[LIVE SUPABASE ADMIN OPERATIONAL DATA]\n` +
    `• Enquiries CRM: Total=${adminSummary.enquiries.total}, New=${adminSummary.enquiries.newLeads}, Site Visits=${adminSummary.enquiries.siteVisits}, Contacted=${adminSummary.enquiries.contacted}, Closed=${adminSummary.enquiries.closed}` +
    `${ticketsSection}${settingsSection}\n` +
    `• Recent Enquiries:\n${recentLeadsText}\n\n` +
    `• Inventory Overview: Total Units=${adminSummary.inventory.totalProperties} (Published=${adminSummary.inventory.publishedProperties}, Drafts=${adminSummary.inventory.draftProperties}, Featured=${adminSummary.inventory.featuredProperties}, Non-Featured=${adminSummary.inventory.nonFeaturedProperties})\n` +
    `• Projects Overview: Total Projects=${adminSummary.inventory.totalProjects} (Published=${adminSummary.inventory.publishedProjects}, Draft=${adminSummary.inventory.draftProjects}, Featured=${adminSummary.inventory.featuredProjects}, Non-Featured=${adminSummary.inventory.nonFeaturedProjects})\n` +
    `• Units by Locality: ${localityText || 'None'}\n` +
    `• Units by Configuration: ${configText || 'None'}\n` +
    `• Blogs: Total=${adminSummary.blogs.total} (Published=${adminSummary.blogs.published}, Drafts=${adminSummary.blogs.draft})\n\n` +
    `[ALL PROJECTS IN DATABASE (${dataset.projects.length})]:\n${projectLines}\n\n` +
    `[ALL BLOG POSTS (${dataset.blogs.length})]:\n${blogLines}\n\n` +
    `[ADMIN OPERATIONS MANUAL & ROUTES]:\n${formatAdminGuideForCopilot()}`
  );
}

export function buildDeterministicAdminReply(params: {
  query: ParsedInventoryQuery;
  inventoryResult: InventorySearchResult;
  adminSummary: LiveAdminOperationalSummary;
  knowledge: ReturnType<typeof searchKnowledgeRecords>;
  dataset: LiveChatDataset;
}): string {
  const { query, inventoryResult, adminSummary, dataset } = params;

  if (query.intent === 'emi') {
    return buildEmiBreakdownReply(query.rawMessage);
  }

  if (query.intent === 'admin_leads') {
    const recent =
      adminSummary.enquiries.recent.length > 0
        ? `\n\n**Latest Enquiries:**\n` +
          adminSummary.enquiries.recent
            .map(
              (e) =>
                `• **${e.name}** (${e.mobile || e.email || 'No phone'}) — ${e.propertyTitle || 'General'} [${e.status}]`
            )
            .join('\n')
        : '';

    return (
      `📊 **Live CRM & Lead Summary:**\n` +
      `• **Total Leads:** ${adminSummary.enquiries.total}\n` +
      `• **New Leads:** ${adminSummary.enquiries.newLeads}\n` +
      `• **Site Visits Scheduled:** ${adminSummary.enquiries.siteVisits}\n` +
      `• **Contacted:** ${adminSummary.enquiries.contacted} | **Closed:** ${adminSummary.enquiries.closed}` +
      recent +
      `\n\n[Manage Leads](/admin/enquiries)`
    );
  }

  if (query.intent === 'admin_blog') {
    const list = adminSummary.blogs.titles
      .map((b, idx) => `${idx + 1}. **${b.title}** (*${b.category}* · ${b.published ? 'Published' : 'Draft'})`)
      .join('\n');
    return (
      `✍️ **Blog & Content Inventory:**\n` +
      `Total: **${adminSummary.blogs.total}** articles (**${adminSummary.blogs.published}** published, **${adminSummary.blogs.draft}** drafts)\n\n` +
      list +
      `\n\n[Open Blog Admin](/admin/blog)`
    );
  }

  if (query.hasExplicitPropertyCriteria) {
    if (inventoryResult.totalMatches === 0) {
      return (
        `No listings matched **${inventoryResult.appliedFilterLabels.join(' • ')}** across the live database (Total matches: **0**).\n\n` +
        `Overall Inventory: **${adminSummary.inventory.totalProperties}** units across **${adminSummary.inventory.totalProjects}** projects.\n\n` +
        `[Manage Properties](/admin/properties) | [Manage Projects](/admin/projects)`
      );
    }

    const lines = inventoryResult.matches
      .map(
        (m, idx) =>
          `${idx + 1}. **${m.title}** (${m.configuration} · ${m.category}) — ${m.localityName} · ${m.priceDisplay} · ${m.isFeatured ? 'Featured' : 'Non-Featured'} · ${m.status} ([View](/property/${m.slug}))`
      )
      .join('\n');

    return (
      `🏠 **Filtered Inventory Results (${inventoryResult.totalMatches} unit(s) across ${inventoryResult.projects.length} project(s)):**\n\n` +
      lines +
      `\n\n[Manage Properties](/admin/properties) | [Manage Projects](/admin/projects)`
    );
  }

  // Check Admin Guide lookup queries before full inventory dump
  if (
    /\b(how to|how do i|guide|help|where can i|steps|workflow|extract coordinates|short link|whatsapp|support ticket|chatbot toggle|copilot|rera)\b/i.test(
      query.rawMessage
    )
  ) {
    const matchedSections = searchAdminGuide(query.rawMessage);
    if (matchedSections.length > 0) {
      const topArticles = matchedSections.flatMap((s) => s.articles).slice(0, 3);
      return (
        `📖 **Admin Guide Reference:**\n\n` +
        topArticles
          .map(
            (art) =>
              `**${art.title}** ([${art.adminRouteLabel}](${art.adminRoute}))\n` +
              art.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n')
          )
          .join('\n\n') +
        `\n\n[Open Full Admin Guide](/admin/help)`
      );
    }
  }

  // Full admin inventory health summary
  const locBreakdown = adminSummary.inventory.localityBreakdown
    .map((l) => `• ${l.name}: ${l.count} units`)
    .join('\n');
  const projBreakdown = dataset.projects
    .map(
      (p, idx) =>
        `${idx + 1}. **${p.name}** (${p.localityName}) — ${p.isFeatured ? 'Featured' : 'Non-Featured'} · ${p.isPublished ? 'Published' : 'Draft'}`
    )
    .join('\n');

  return (
    `🏠 **Complete Inventory & Project Summary:**\n` +
    `• **Total Units:** ${adminSummary.inventory.totalProperties} (**${adminSummary.inventory.publishedProperties}** published, **${adminSummary.inventory.draftProperties}** drafts)\n` +
    `• **Featured vs Non-Featured Units:** ${adminSummary.inventory.featuredProperties} featured, ${adminSummary.inventory.nonFeaturedProperties} non-featured\n` +
    `• **Total Projects:** ${adminSummary.inventory.totalProjects} (**${adminSummary.inventory.featuredProjects}** featured, **${adminSummary.inventory.nonFeaturedProjects}** non-featured)\n\n` +
    `**Locality Breakdown:**\n${locBreakdown}\n\n` +
    `**All Projects:**\n${projBreakdown}\n\n` +
    `[Manage Properties](/admin/properties) | [Manage Projects](/admin/projects)`
  );
}

export async function executeGroundedChatTurn(params: {
  message: string;
  previousMessages?: ChatTurnMessage[];
  mode: 'public' | 'admin';
  userName?: string;
  dataset: LiveChatDataset;
  adminSummary?: LiveAdminOperationalSummary;
  aiConfig?: ChatAiConfig;
}): Promise<ChatTurnResult> {
  const {
    message,
    previousMessages = [],
    mode,
    userName = 'there',
    dataset,
    adminSummary,
    aiConfig,
  } = params;

  const previousUserMessages = previousMessages
    .filter((m) => m.role === 'user')
    .map((m) => m.content);

  const parsedQuery = parseChatQuery(message, {
    mode,
    localities: dataset.localities,
    knownEntityNames: dataset.knownEntityNames,
    previousUserMessages,
  });

  const inventoryResult = filterInventoryRecords(dataset.inventory, parsedQuery, {
    isAdmin: mode === 'admin',
  });

  const knowledge = searchKnowledgeRecords({
    message,
    blogs: dataset.blogs,
    faqs: dataset.faqs,
  });

  const fallbackReply =
    mode === 'admin' && adminSummary
      ? buildDeterministicAdminReply({
          query: parsedQuery,
          inventoryResult,
          adminSummary,
          knowledge,
          dataset,
        })
      : buildDeterministicPublicReply({
          query: parsedQuery,
          inventoryResult,
          knowledge,
          businessInfo: dataset.businessInfo,
          userName,
        });

  const inventoryContext =
    parsedQuery.intent === 'emi' ? '' : formatInventoryContextForLlm(inventoryResult, parsedQuery);
  const knowledgeContext = buildKnowledgeContextBlock(knowledge, dataset);
  const exactEmiHint =
    parsedQuery.intent === 'emi' ? `\n\n[EXACT PRE-COMPUTED EMI REFERENCE]:\n${fallbackReply}` : '';

  const systemPrompt =
    mode === 'admin' && adminSummary
      ? `You are Property Brain Copilot for Property Spot Homes (propertyspothomes.com).\n` +
        `Assisting authenticated admin: ${userName}.\n\n` +
        `${buildAdminOperationalContext(adminSummary, dataset)}${exactEmiHint}\n\n` +
        `${inventoryContext ? `${inventoryContext}\n\n` : ''}` +
        `${knowledgeContext}\n\n` +
        `SUPPORTED DIRECT DATABASE ACTIONS (emit AT MOST ONE [ADMIN_ACTION:{...}] tag at the very end ONLY when the admin explicitly asks you to make a change):\n` +
        `- Toggle user-facing AI bot: [ADMIN_ACTION:{"type":"toggle_user_chatbot","enabled":false}]\n` +
        `- Toggle Price Insights visibility: [ADMIN_ACTION:{"type":"toggle_insights_section","enabled":true}]\n` +
        `- Update settings (ai_greeting, contact_phone, whatsapp_number, contact_email, support_email, office_address, business_hours, hero_stat_localities, hero_stat_properties): [ADMIN_ACTION:{"type":"update_global_setting","key":"support_email","value":"support@propertyspothomes.com"}]\n` +
        `- Update lead status (new|contracted|site_visit_scheduled|closed|spam): [ADMIN_ACTION:{"type":"update_enquiry_status","target":"Customer Name or ID","status":"contacted"}]\n` +
        `- Update support ticket (status: open|in_progress|resolved|closed, priority: low|normal|high|urgent): [ADMIN_ACTION:{"type":"update_support_ticket","target":"Subject or ID","status":"resolved"}]\n` +
        `- Publish/feature project: [ADMIN_ACTION:{"type":"update_project_flags","target":"Project Name","is_published":true,"is_featured":false}]\n` +
        `- Publish/feature unit: [ADMIN_ACTION:{"type":"update_property_flags","target":"Unit Title","status":"published"}]\n` +
        `- Create draft blog post: [ADMIN_ACTION:{"type":"create_blog_draft","title":"...","category":"...","excerpt":"...","content":"<p>...</p>"}]\n\n` +
        `STRICT GROUNDING RULES:\n` +
        `1. Report EXACT counts and project/unit breakdowns directly from the live operational metrics and database query results above. Do NOT omit non-featured projects or properties; whenever mentioning featured vs non-featured breakdowns, explicitly name any non-featured project(s) cleanly.\n` +
        `2. When Exact Total Matching Units > 0, list EVERY matching unit or project from the query results (include Featured and Non-Featured equally; never stop at 3-5 examples when more match).\n` +
        `3. If Exact Total Matching Units is 0 for an inventory filter query, clearly state that 0 listings match and do NOT invent or substitute other listings as matching.\n` +
        `4. Never invent property names, slugs, prices, RERA numbers, lead counts, or customer names. Quote EMI numbers verbatim.\n` +
        `5. Only emit [ADMIN_ACTION:{...}] when the admin explicitly asks to update/create/toggle something; never delete records via action tags. Never print bracket section headers verbatim. Include helpful dashboard links like [Manage Properties](/admin/properties), [Manage Projects](/admin/projects), [Enquiries](/admin/enquiries), [Support Tickets](/admin/support), [Users Directory](/admin/users), [Pages](/admin/pages), [Site Settings](/admin/site-settings), [Blog Admin](/admin/blog), [Admin Guide](/admin/help).`
      : `You are Property Spot AI, the helpful real estate assistant for Property Spot Homes (propertyspothomes.com).\n` +
        `User Name: ${userName}\n\n` +
        `${inventoryContext}${exactEmiHint}\n\n` +
        `${knowledgeContext}\n\n` +
        `STRICT GROUNDING RULES:\n` +
        `1. ALWAYS state the exact total match count ("Found N matching...") whenever answering property search or availability questions.\n` +
        `2. When Exact Total Matching Units > 0, list EVERY matching unit or project shown in the database query results (include both Featured and Non-Featured equally; never stop at just 1 or 2 examples when more match).\n` +
        `3. Copy exact titles, prices, configurations, carpet areas, RERA numbers, and links ([Property Title](/property/slug) or [Project](/projects/slug)) verbatim from the database block.\n` +
        `4. When Exact Total Matching Units is 0, clearly tell the user that ZERO (0) properties in our database currently match those criteria. NEVER invent a property, NEVER guess a price or RERA ID, and NEVER present unrelated listings as a match.\n` +
        `5. For EMI questions, quote the exact computed figures verbatim and link [Home Loan EMI Calculator](/#emi-calculator).\n` +
        `6. For RERA, Buying Process, Home Loans, Locality comparisons, Commercial shops, or NRI buyer questions, answer using the Help Center FAQs and Property Spot blog articles above with clickable markdown links like [Guide Title](/blog/slug). Never print internal bracket section headers verbatim.\n` +
        `7. Include direct advisory contact (${dataset.businessInfo.contactPhone}, ${dataset.businessInfo.businessHours}) for site visits.`;

  // Fast deterministic path for greetings and exact EMI calculations (guaranteed precision, zero leakage)
  if (parsedQuery.intent === 'greeting' || parsedQuery.intent === 'emi') {
    return {
      reply: fallbackReply,
      source: 'fallback',
      parsedQuery,
      inventoryResult,
      matchedBlogSlugs: knowledge.matchedBlogs.map((b) => b.slug),
      matchedFaqCount: knowledge.matchedFaqs.length,
    };
  }

  if (aiConfig && !aiConfig.skipAi && aiConfig.accountId && aiConfig.token) {
    const modelsToTry = [aiConfig.primaryModel, aiConfig.fallbackModel].filter(
      (m): m is string => Boolean(m)
    );
    const recentHistory = previousMessages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    for (const model of modelsToTry) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 18000);
        const cfEndpoint = `https://api.cloudflare.com/client/v4/accounts/${aiConfig.accountId}/ai/run/${model}`;

        const aiRes = await fetch(cfEndpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${aiConfig.token}`,
            'cf-aig-gateway-id': 'default',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messages: [
              { role: 'system', content: systemPrompt },
              ...recentHistory,
              { role: 'user', content: message },
            ],
            max_tokens: 1400,
            temperature: 0.1,
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (aiRes.ok) {
          const aiData = await aiRes.json();
          const replyText =
            aiData.result?.response ||
            aiData.result?.choices?.[0]?.message?.content ||
            aiData.response;

          if (replyText && typeof replyText === 'string' && replyText.trim().length > 0) {
            return {
              reply: replyText.trim(),
              source: 'workers_ai',
              modelUsed: model,
              parsedQuery,
              inventoryResult,
              matchedBlogSlugs: knowledge.matchedBlogs.map((b) => b.slug),
              matchedFaqCount: knowledge.matchedFaqs.length,
            };
          }
        } else {
          console.warn(`[chat] Cloudflare model ${model} returned status ${aiRes.status}`);
        }
      } catch (err) {
        console.warn(`[chat] Cloudflare model ${model} attempt failed:`, err);
      }
    }
  }

  return {
    reply: fallbackReply,
    source: 'fallback',
    parsedQuery,
    inventoryResult,
    matchedBlogSlugs: knowledge.matchedBlogs.map((b) => b.slug),
    matchedFaqCount: knowledge.matchedFaqs.length,
  };
}
