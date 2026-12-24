import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { checkSharedRateLimit } from '@/lib/utils/rate-limit';
import {
  loadLiveAdminOperationalSummary,
  loadLiveChatDataset,
} from '@/lib/chat/retrieval';
import {
  executeAdminCopilotAction,
  extractAdminActionTag,
  parseDirectAdminAction,
} from '@/lib/chat/admin-actions';
import { executeGroundedChatTurn, type ChatTurnMessage } from '@/lib/chat/engine';

const PRIMARY_MODEL = process.env.CLOUDFLARE_AI_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const SECONDARY_FALLBACK_MODEL = '@cf/meta/llama-3.2-3b-instruct';

export async function POST(req: NextRequest) {
  try {
    const supabaseAdmin = createAdminClient();

    // 1. AUTHENTICATION GATING: Registered/Logged-in Users Only
    const authHeader = req.headers.get('Authorization');
    const accessToken = authHeader?.replace(/^Bearer\s+/i, '').trim();

    if (!accessToken) {
      return NextResponse.json(
        {
          error: 'Authentication required',
          message: 'Please sign in or register to chat with Property Spot Homes AI.',
          authRequired: true,
        },
        { status: 401 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (authError || !user) {
      return NextResponse.json(
        {
          error: 'Session expired or invalid',
          message: 'Your session has expired. Please sign in again.',
          authRequired: true,
        },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { messages, mode = 'public' } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'messages array is required' }, { status: 400 });
    }

    // 2. Rate limit check (15 requests per 60 seconds)
    const clientIdentifier = user.id || req.headers.get('x-forwarded-for') || 'unknown';
    if (!(await checkSharedRateLimit('chat', clientIdentifier, 15, 60000))) {
      return NextResponse.json(
        {
          error: 'Too Many Requests',
          message:
            'You have sent several messages in a short time. Please wait a moment before sending another.',
        },
        { status: 429 }
      );
    }

    const userName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      (user.email ? user.email.split('@')[0] : 'there');

    const chatMode: 'public' | 'admin' = mode === 'admin' ? 'admin' : 'public';

    // 3. ADMIN ROLE VALIDATION (If mode === 'admin')
    if (chatMode === 'admin') {
      const { data: adminRecord } = await supabaseAdmin
        .from('admin_users')
        .select('id, role')
        .or(`id.eq.${user.id},email.eq.${user.email}`)
        .maybeSingle();

      if (!adminRecord) {
        return NextResponse.json(
          {
            error: 'Forbidden',
            message: 'You do not have administrative privileges to access Admin AI Copilot.',
          },
          { status: 403 }
        );
      }
    }

    const normalizedHistory: ChatTurnMessage[] = messages.map((m: any) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content || m.text || '').trim(),
    }));

    const lastUserIndex = normalizedHistory.map((m) => m.role).lastIndexOf('user');
    const latestUserMessage =
      lastUserIndex >= 0 ? normalizedHistory[lastUserIndex].content : '';
    const priorMessages = lastUserIndex > 0 ? normalizedHistory.slice(0, lastUserIndex) : [];

    // 3b. ADMIN DIRECT MUTATION FAST-PATH (Strictly verified admin only)
    if (chatMode === 'admin') {
      const directAction = parseDirectAdminAction(latestUserMessage);
      if (directAction) {
        const execRes = await executeAdminCopilotAction(directAction, supabaseAdmin);
        const linkPart =
          execRes.linkHref && execRes.linkLabel
            ? `\n\n[${execRes.linkLabel}](${execRes.linkHref})`
            : '';
        return NextResponse.json({
          reply: `${execRes.executed ? '✅' : '⚠️'} ${execRes.summary}${linkPart}`,
          actionExecuted: execRes.executed,
        });
      }
    }

    // 4. LOAD FULL LIVE SUPABASE DATASET (No arbitrary 5-item cap; includes featured & non-featured)
    const dataset = await loadLiveChatDataset(supabaseAdmin);
    const adminSummary =
      chatMode === 'admin'
        ? await loadLiveAdminOperationalSummary(supabaseAdmin, dataset)
        : undefined;

    const cfAccountId = process.env.CLOUDFLARE_ACCOUNT_ID || '';
    const cfAiToken =
      process.env.CLOUDFLARE_AI_API_TOKEN || process.env.CLOUDFLARE_AI_GATEWAY_TOKEN || '';

    const result = await executeGroundedChatTurn({
      message: latestUserMessage,
      previousMessages: priorMessages,
      mode: chatMode,
      userName,
      dataset,
      adminSummary,
      aiConfig:
        cfAccountId && cfAiToken
          ? {
              accountId: cfAccountId,
              token: cfAiToken,
              primaryModel: PRIMARY_MODEL,
              fallbackModel: SECONDARY_FALLBACK_MODEL,
            }
          : undefined,
    });

    if (chatMode === 'admin') {
      const { cleanReply, action } = extractAdminActionTag(result.reply);
      if (action) {
        const execRes = await executeAdminCopilotAction(action, supabaseAdmin);
        const linkPart =
          execRes.linkHref && execRes.linkLabel
            ? ` ([${execRes.linkLabel}](${execRes.linkHref}))`
            : '';
        const statusLine = `\n\n${execRes.executed ? '✅' : '⚠️'} ${execRes.summary}${linkPart}`;
        return NextResponse.json({
          reply: `${cleanReply}${statusLine}`.trim(),
          actionExecuted: execRes.executed,
        });
      }
      return NextResponse.json({ reply: cleanReply, actionExecuted: false });
    }

    return NextResponse.json({ reply: result.reply });
  } catch (err: unknown) {
    console.error('[/api/chat error]:', err);
    return NextResponse.json({
      reply:
        'Welcome to Property Spot Homes! I am here to help you find verified properties across the Palghar–Andheri corridor, calculate loan EMIs, or answer RERA and buying process questions. What would you like to check today?',
    });
  }
}

function getAllowedChatCorsOrigin(originHeader: string | null): string | null {
  if (!originHeader) return null;
  try {
    const parsed = new URL(originHeader);
    const host = parsed.hostname.toLowerCase();
    const configuredSite = process.env.NEXT_PUBLIC_SITE_URL;
    let configuredHost: string | null = null;
    if (configuredSite) {
      try {
        configuredHost = new URL(configuredSite).hostname.toLowerCase();
      } catch {
        configuredHost = null;
      }
    }

    const isAllowed =
      host === 'propertyspothomes.com' ||
      host === 'www.propertyspothomes.com' ||
      (configuredHost !== null && host === configuredHost) ||
      host.endsWith('.workers.dev') ||
      (process.env.NODE_ENV !== 'production' && (host === 'localhost' || host === '127.0.0.1'));

    return isAllowed ? parsed.origin : null;
  } catch {
    return null;
  }
}

export async function OPTIONS(req: NextRequest) {
  const allowedOrigin = getAllowedChatCorsOrigin(req.headers.get('origin'));
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };
  if (allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
  }
  return new NextResponse(null, { status: 204, headers });
}
