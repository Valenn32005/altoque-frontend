import { describe, expect, it } from 'vitest';
import { buildChatExportText } from './chatExport';
import type { ChatMessage, ConversationSummary } from '../types/chat';

const conversation = {
  id: 1,
  serviceRequestTitle: 'Cambio de cerradura',
  counterpartName: 'Paula B.',
} as ConversationSummary;

const base = {
  conversationId: 1,
  senderUserId: 1,
  attachment: null,
  readAt: null,
  createdAt: '2026-11-17T12:00:00Z',
};

describe('buildChatExportText', () => {
  it('lista cada mensaje con su autor y marca las imágenes', () => {
    const messages: ChatMessage[] = [
      { ...base, id: 1, mine: true, type: 'TEXT', content: 'Hola' },
      { ...base, id: 2, mine: false, type: 'TEXT', content: 'Buenas' },
      {
        ...base,
        id: 3,
        mine: false,
        type: 'IMAGE',
        content: null,
        attachment: {
          imageUrl: '/media/a.png',
          contentType: 'image/png',
          sizeBytes: 10,
          originalFilename: 'a.png',
        },
      },
    ];

    const text = buildChatExportText(conversation, messages, 'Martín');

    expect(text).toContain('Trabajo: Cambio de cerradura');
    expect(text).toMatch(/\] Martín: Hola/);
    expect(text).toMatch(/\] Paula B\.: Buenas/);
    expect(text).toMatch(/\] Paula B\.: \[Imagen: a\.png\]/);
  });
});
