export interface TelegramDispatchResult {
  status: 'sent' | 'mock_delivered' | 'failed';
  detail: string;
}

export class TelegramService {
  private botToken: string;
  private chatId: string;
  private disableNetwork: boolean;
  private botUsername: string;

  constructor(options?: { botToken?: string; chatId?: string; disableNetwork?: boolean }) {
    this.botToken = (options?.botToken ?? process.env.TELEGRAM_BOT_TOKEN ?? '').trim();
    this.chatId = (options?.chatId ?? process.env.TELEGRAM_CHAT_ID ?? '').trim();
    this.disableNetwork = Boolean(options?.disableNetwork);
    this.botUsername = (process.env.TELEGRAM_BOT_USERNAME ?? '').trim().replace(/^@/, '');
    // Ask Telegram which bot this token belongs to, so the app shows the real username.
    if (this.botToken && !this.botUsername && !this.disableNetwork) {
      void this.lookUpBotUsername();
    }
  }

  private async lookUpBotUsername(): Promise<void> {
    try {
      const res = await fetch(`https://api.telegram.org/bot${this.botToken}/getMe`, {
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { ok?: boolean; result?: { username?: string } };
      if (data.ok && data.result?.username) this.botUsername = data.result.username;
    } catch {
      // The handle is only a label; delivery does not depend on it.
    }
  }

  /** Label for messages and the UI, for example "@MacarTeam11_bot". */
  getBotHandle(): string {
    if (this.botUsername) return `@${this.botUsername}`;
    return this.botToken ? 'your Telegram bot' : 'the Telegram bot';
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
      botHandle: this.getBotHandle(),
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
          `Bot token active, waiting for Chat ID: send /start to ${this.getBotHandle()} or set TELEGRAM_CHAT_ID.`,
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
          detail: `Delivered live to Telegram via ${this.getBotHandle()}.`,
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
