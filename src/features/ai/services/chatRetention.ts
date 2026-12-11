export const AI_CHAT_TTL_MS = 24 * 60 * 60 * 1000;

export function isAiChatExpired(
  lastActivityAt: string | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!lastActivityAt) return false;
  const parsed = Date.parse(lastActivityAt);
  if (Number.isNaN(parsed)) return false;
  return nowMs - parsed >= AI_CHAT_TTL_MS;
}
