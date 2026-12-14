const { createApp } = require('../../dist/app.js');
const { createSession } = require('../../dist/services/sessions.js');

async function serve(t, options = {}) {
  const ctx = options.app
    ? { app: options.app }
    : createApp({
        dbPath: ':memory:',
        disableTelegramNetwork: true,
        ...options,
      });

  const server = ctx.app.listen(0, '127.0.0.1');
  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeAllConnections();
      })
  );
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  const base = `http://127.0.0.1:${server.address().port}`;

  // Real sessions created directly in the test database, so no requests are recorded by monitoring.
  const accounts = { admin: 'usr-1', manager2: 'usr-2', manager: 'usr-3', staff: 'usr-4' };
  const tokens = {};
  if (ctx.db) {
    for (const [name, userId] of Object.entries(accounts)) {
      tokens[name] = createSession(ctx.db, userId).token;
    }
  }

  const request = async (method, path, reqOptions = {}) => {
    const response = await fetch(base + path, {
      method,
      headers: { Authorization: `Bearer ${tokens.admin}`, ...reqOptions.headers },
      body: reqOptions.body,
    });
    const text = await response.text();
    return {
      status: response.status,
      headers: response.headers,
      text,
      body:
        text && response.headers.get('content-type')?.includes('application/json')
          ? JSON.parse(text)
          : undefined,
    };
  };

  request.ctx = ctx;
  request.tokens = tokens;
  return request;
}

module.exports = { serve };
