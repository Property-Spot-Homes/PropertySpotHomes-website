/**
 * Determines whether the public / user-facing AI chatbot widget is enabled.
 * Defaults to hidden (`false`) unless explicitly enabled (`'true'`) from Admin settings.
 */
export function isPublicAiChatbotEnabled(
  settings?: Record<string, string | undefined | null> | null
): boolean {
  return settings?.ai_chatbot_enabled?.trim().toLowerCase() === 'true';
}
