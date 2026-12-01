import type { ChatMessage, ChatSession, StudyContextPayload } from '../types';
import { StorageService } from './StorageService';

export interface AIStatusResponse {
  configured: boolean;
  provider: string;
  model: string;
}

const MAX_HISTORY_TO_SEND = 16;

function createId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/**
 * Mengelola riwayat percakapan StudyTrack AI di localStorage (key terpisah: studytrack:ai-chats)
 * serta komunikasi HTTP/SSE dengan backend /api/chat dan /api/chat/stream.
 */
export class AIChatService {
  private readonly storage = new StorageService<ChatSession[]>('studytrack:ai-chats', []);

  getSessions(): ChatSession[] {
    return [...this.storage.read()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  saveSessions(sessions: ChatSession[]): void {
    this.storage.write(sessions);
  }

  createSession(title = 'Percakapan Baru'): ChatSession {
    const now = new Date().toISOString();
    return {
      id: createId(),
      title,
      updatedAt: now,
      messages: [],
    };
  }

  createMessage(role: ChatMessage['role'], text: string, isError = false): ChatMessage {
    return {
      id: createId(),
      role,
      text,
      createdAt: new Date().toISOString(),
      isError,
    };
  }

  async getStatus(): Promise<AIStatusResponse> {
    const res = await fetch('/api/ai/status');
    if (!res.ok) {
      throw new Error('Gagal memeriksa status layanan AI.');
    }
    return (await res.json()) as AIStatusResponse;
  }

  async sendMessage(
    message: string,
    history: ChatMessage[],
    context: StudyContextPayload,
  ): Promise<string> {
    const trimmedHistory = history
      .filter((m) => !m.isError && m.text.trim().length > 0)
      .slice(-MAX_HISTORY_TO_SEND)
      .map((m) => ({ role: m.role, text: m.text }));

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history: trimmedHistory, context }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      reply?: string;
      error?: { message?: string };
    };

    if (!res.ok || !data.reply) {
      throw new Error(data.error?.message ?? 'Gagal mendapatkan respons dari StudyTrack AI.');
    }
    return data.reply;
  }

  async streamMessage(
    message: string,
    history: ChatMessage[],
    context: StudyContextPayload,
    onChunk: (chunkText: string) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    const trimmedHistory = history
      .filter((m) => !m.isError && m.text.trim().length > 0)
      .slice(-MAX_HISTORY_TO_SEND)
      .map((m) => ({ role: m.role, text: m.text }));

    const res = await fetch('/api/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history: trimmedHistory, context }),
      signal,
    });

    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      throw new Error(errData.error?.message ?? 'Gagal terhubung ke layanan AI.');
    }

    if (!res.body) {
      throw new Error('Browser tidak mendukung streaming respons.');
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const jsonStr = trimmed.slice(5).trim();
        if (!jsonStr) continue;

        let event: { type?: string; text?: string; message?: string };
        try {
          event = JSON.parse(jsonStr) as { type?: string; text?: string; message?: string };
        } catch {
          continue;
        }

        if (event.type === 'chunk' && event.text) {
          onChunk(event.text);
        } else if (event.type === 'error') {
          throw new Error(event.message ?? 'Terjadi kesalahan saat menerima jawaban AI.');
        }
      }
    }
  }
}
