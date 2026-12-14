const assert = require('node:assert/strict');
const { test } = require('node:test');
const { TelegramService } = require('../dist/services/telegramService.js');

test('bot handle reflects the configured bot instead of a hard-coded name', async () => {
  const previous = { token: process.env.TELEGRAM_BOT_TOKEN, name: process.env.TELEGRAM_BOT_USERNAME };
  try {
    process.env.TELEGRAM_BOT_TOKEN = '';
    process.env.TELEGRAM_BOT_USERNAME = '';
    assert.equal(new TelegramService({ disableNetwork: true }).getPublicStatus().botHandle, 'the Telegram bot');

    process.env.TELEGRAM_BOT_TOKEN = 'test-token';
    assert.equal(new TelegramService({ disableNetwork: true }).getBotHandle(), 'your Telegram bot');

    process.env.TELEGRAM_BOT_USERNAME = '@Macar_Team11_bot';
    const service = new TelegramService({ disableNetwork: true });
    assert.equal(service.getPublicStatus().botHandle, '@Macar_Team11_bot');
    assert.doesNotMatch((await service.sendAlertMessage('x')).detail, /MacarRestaurant/);
  } finally {
    for (const [key, value] of [['TELEGRAM_BOT_TOKEN', previous.token], ['TELEGRAM_BOT_USERNAME', previous.name]]) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
