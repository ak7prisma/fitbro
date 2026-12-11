/// <reference types="jest" />
import { useFitBroStore } from '@/core/store/useFitBroStore';

import { AI_CHAT_TTL_MS, isAiChatExpired } from '../chatRetention';

describe('AI chat retention and clear chat', () => {
  it('detects 24-hour expiration accurately', () => {
    const now = 1_700_000_000_000;
    expect(isAiChatExpired(null, now)).toBe(false);
    expect(isAiChatExpired('invalid-date', now)).toBe(false);

    const under24h = new Date(now - (AI_CHAT_TTL_MS - 60_000)).toISOString();
    expect(isAiChatExpired(under24h, now)).toBe(false);

    const exact24h = new Date(now - AI_CHAT_TTL_MS).toISOString();
    expect(isAiChatExpired(exact24h, now)).toBe(true);

    const over24h = new Date(now - (AI_CHAT_TTL_MS + 3_600_000)).toISOString();
    expect(isAiChatExpired(over24h, now)).toBe(true);
  });

  it('clears chat messages manually and prunes messages older than 24 hours', () => {
    useFitBroStore.getState().clearAiChat();
    expect(useFitBroStore.getState().aiChatMessages).toEqual([]);

    useFitBroStore.getState().sendAiChatMessage('Halo coach', 'ringkasan');
    expect(useFitBroStore.getState().aiChatMessages.length).toBe(2);
    expect(useFitBroStore.getState().aiChatLastActivityAt).not.toBeNull();

    // Not expired yet -> pruneExpiredAiChat returns false
    expect(useFitBroStore.getState().pruneExpiredAiChat()).toBe(false);
    expect(useFitBroStore.getState().aiChatMessages.length).toBe(2);

    // Simulate > 24h elapsed
    useFitBroStore.setState({
      aiChatLastActivityAt: new Date(Date.now() - AI_CHAT_TTL_MS - 1_000).toISOString(),
    });
    expect(useFitBroStore.getState().pruneExpiredAiChat()).toBe(true);
    expect(useFitBroStore.getState().aiChatMessages).toEqual([]);
    expect(useFitBroStore.getState().aiChatLastActivityAt).toBeNull();
  });
});
