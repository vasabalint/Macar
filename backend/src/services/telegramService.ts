export interface TelegramDispatchResult {
  status: 'sent' | 'mock_delivered' | 'failed';
  detail: string;
}

export class TelegramService {
  private botToken: string;
  private chatId: string;
  private disableNetwork: boolean;

  constructor(options?: { botToken?: string; chatId?: string; disableNetwork?: boolean }) {
    this.botToken = (options?.botToken ?? process.env.TELEGRAM_BOT_TOKEN ?? '').trim();
    this.chatId = (options?.chatId ?? process.env.TELEGRAM_CHAT_ID ?? '').trim();
    this.disableNetwork = Boolean(options?.disableNetwork);
  }

  setChatId(chatId: string): void {
    this.chatId = chatId.trim();
  }

  getPublicStatus(): {
    botConfigured: boolean;
    chatIdConfigured: boolean;
    chatIdMasked: string | null;
    botHandle: string;
  } {
    const masked =
      this.chatId.length > 4
        ? `${this.chatId.slice(0, 2)}***${this.chatId.slice(-2)}`
        : this.chatId
        ? '***'
        : null;
    return {
      botConfigured: Boolean(this.botToken),
      chatIdConfigured: Boolean(this.chatId),
      chatIdMasked: masked,
      botHandle: '@MacarRestaurant_Bot',
    };
  }

  async resolveChatIdIfNeeded(): Promise<string> {
    if (this.chatId || !this.botToken || this.disableNetwork) {
      return this.chatId;
    }

    try {
      const res = await fetch(`https://api.telegram.org/bot${this.botToken}/getUpdates`, {
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) return '';
      const data = (await res.json()) as {
        ok?: boolean;
        result?: Array<{
          message?: { chat?: { id?: number | string } };
          channel_post?: { chat?: { id?: number | string } };
          my_chat_member?: { chat?: { id?: number | string } };
        }>;
      };
      const updates = data.result || [];
      for (let i = updates.length - 1; i >= 0; i--) {
        const u = updates[i];
        const foundId =
          u.message?.chat?.id ?? u.channel_post?.chat?.id ?? u.my_chat_member?.chat?.id;
        if (foundId !== undefined) {
          this.chatId = String(foundId);
          return this.chatId;
        }
      }
    } catch {
      // Safe fallback handled by caller
    }

    return '';
  }

  async sendAlertMessage(htmlFormattedMessage: string): Promise<TelegramDispatchResult> {
    if (!this.botToken || this.disableNetwork) {
      return {
        status: 'mock_delivered',
        detail: this.disableNetwork
          ? 'Test mode: Alert recorded in SQLite audit stream.'
          : 'Simulated delivery: Set TELEGRAM_BOT_TOKEN in server .env to dispatch live Telegram pushes.',
      };
    }

    const resolvedChatId = await this.resolveChatIdIfNeeded();
    if (!resolvedChatId) {
      return {
        status: 'mock_delivered',
        detail:
          'Bot token active, waiting for Chat ID: Send /start to @MacarRestaurant_Bot or set TELEGRAM_CHAT_ID.',
      };
    }

    try {
      const res = await fetch(`https://api.telegram.org/bot${this.botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: resolvedChatId,
          text: htmlFormattedMessage,
          parse_mode: 'HTML',
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (res.ok) {
        const result = (await res.json()) as { ok?: boolean };
        if (result.ok !== true) {
          return { status: 'failed', detail: 'Telegram did not confirm delivery.' };
        }
        return {
          status: 'sent',
          detail: 'Delivered live to Telegram channel via @MacarRestaurant_Bot.',
        };
      }

      const err = (await res.json().catch(() => ({}))) as { description?: string };
      return {
        status: 'failed',
        detail: `Telegram API Error (${res.status}): ${err.description || res.statusText}`,
      };
    } catch (networkErr) {
      const msg = networkErr instanceof Error ? networkErr.message : 'Network error';
      return {
        status: 'failed',
        detail: `Network error contacting Telegram: ${msg}`,
      };
    }
  }
}
