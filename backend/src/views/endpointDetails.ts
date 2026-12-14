const item = {
  id: 'menu-1',
  name: 'Royal Shah Pilaf with Chestnuts',
  category: 'Main Course',
  sellingPrice: 28.0,
  description: 'Signature celebratory rice baked inside crispy lavash crust with saffron-infused lamb.',
  isAvailable: true,
  ownerId: 'usr-3',
  estimatedFoodCost: 11.41,
  grossMargin: 16.59,
  foodCostPercent: 40.8,
};
const input = {
  name: 'Tomato Soup',
  category: 'Appetizer',
  sellingPrice: 7.5,
  description: 'Zira tomato soup with toasted lavash.',
  isAvailable: true,
};
const unauthorized = [401, 'UNAUTHORIZED', 'Authentication token is missing. Send it as "Authorization: Bearer <token>".'];
const forbidden = [403, 'FORBIDDEN', 'Access denied (FR-01). Role "staff" cannot perform this action.'];
const missing = [404, 'NOT_FOUND', 'Menu item with id "menu-999" was not found.'];
const conflict = [409, 'CONFLICT', 'A menu item with this name already exists.'];
const invalid = [400, 'VALIDATION_ERROR', 'The request contains invalid or missing fields.'];
const success = (message: string, data: unknown) => ({ success: true, message, data });

interface EndpointExample {
  method: string;
  path: string;
  description: string;
  request: string;
  status: number;
  response: unknown;
  errors: (string | number)[][];
}

const examples: EndpointExample[] = [
  {
    method: 'GET',
    path: '/api/v1/greeting',
    description: 'Open this project overview in your browser.',
    request: 'GET /api/v1/greeting',
    status: 200,
    response: '<!DOCTYPE html>\n<html lang="en">\n  <!-- Macar project overview -->\n</html>',
    errors: [],
  },
  {
    method: 'GET',
    path: '/api/v1/menu-items',
    description: 'List menu items with pagination, category filtering, and live recipe economics.',
    request: 'GET /api/v1/menu-items?page=1&perPage=10&category=Main%20Course',
    status: 200,
    response: { ...success('Menu items retrieved successfully.', [item]), meta: { total: 1, page: 1, perPage: 10 } },
    errors: [unauthorized, [400, 'VALIDATION_ERROR', 'The request contains invalid query parameters.']],
  },
  {
    method: 'GET',
    path: '/api/v1/menu-items/:id',
    description: 'Retrieve a single menu item and its recipe breakdown.',
    request: 'GET /api/v1/menu-items/menu-1',
    status: 200,
    response: success('Menu item retrieved successfully.', item),
    errors: [unauthorized, missing],
  },
  {
    method: 'POST',
    path: '/api/v1/menu-items',
    description: 'Create a menu item with optional recipe composition (Admin/Manager).',
    request: 'POST /api/v1/menu-items',
    status: 201,
    response: success('Menu item created successfully.', { ...item, ...input, id: 'menu-5' }),
    errors: [unauthorized, forbidden, invalid, conflict],
  },
  {
    method: 'PUT',
    path: '/api/v1/menu-items/:id',
    description: "Replace an existing item's editable details (Admin/Manager).",
    request: 'PUT /api/v1/menu-items/menu-1',
    status: 200,
    response: success('Menu item updated successfully.', { ...item, ...input }),
    errors: [unauthorized, forbidden, missing, invalid, conflict],
  },
  {
    method: 'DELETE',
    path: '/api/v1/menu-items/:id',
    description: 'Remove a menu item from the SQLite database (Admin/Manager).',
    request: 'DELETE /api/v1/menu-items/menu-1',
    status: 200,
    response: success('Menu item deleted successfully.', null),
    errors: [unauthorized, forbidden, missing],
  },
  {
    method: 'POST',
    path: '/api/v1/sales',
    description: 'Record a POS sale and atomically deduct recipe ingredients in SQLite.',
    request: 'POST /api/v1/sales',
    status: 201,
    response: success('Sale recorded and recipe stock depleted atomically.', { saleId: 'sale-1734000000', totalRevenue: 28.0 }),
    errors: [unauthorized, invalid, [409, 'INSUFFICIENT_STOCK', 'Transaction rolled back due to insufficient ingredient stock.']],
  },
  {
    method: 'POST',
    path: '/api/v1/ai/summary',
    description: 'Generate rule-validated AI operational digest (Gemini 2.5 Flash + Heuristic Fallback).',
    request: 'POST /api/v1/ai/summary',
    status: 200,
    response: success('Operational summary generated.', { period: 'past 7 days', validationPassed: true, source: 'heuristic_fallback' }),
    errors: [unauthorized, forbidden],
  },
  {
    method: 'GET',
    path: '/api/v1/monitoring/status',
    description: 'Inspect System, Business, and AI metrics, thresholds, and Telegram alert log.',
    request: 'GET /api/v1/monitoring/status',
    status: 200,
    response: success('Monitoring status retrieved.', { metricsCount: 5, categories: ['SYSTEM', 'BUSINESS', 'AI'] }),
    errors: [unauthorized, forbidden],
  },
];

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function highlightJson(value: unknown): string {
  const json = JSON.stringify(value, null, 2);
  return json.replace(
    /"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\b(?:true|false|null)\b|[{}\[\],:]/g,
    (token, offset: number) => {
      let type = 'punctuation';
      if (token.startsWith('"')) {
        type = json.slice(offset + token.length).trimStart().startsWith(':') ? 'key' : 'string';
      } else if (/^-?\d/.test(token)) {
        type = 'number';
      } else if (token === 'true' || token === 'false' || token === 'null') {
        type = 'literal';
      }
      return `<span class="json-${type}">${escapeHtml(token)}</span>`;
    }
  );
}

const content = examples
  .map((example) => {
    const isPublic = example.path === '/api/v1/greeting';
    let request = example.request;
    if (!isPublic) request += '\nAuthorization: Bearer <token from POST /api/v1/auth/login>';
    if (example.method === 'POST' || example.method === 'PUT') {
      request += '\nContent-Type: application/json';
    }
    const requestHtml =
      escapeHtml(request) +
      (example.path.startsWith('/api/v1/menu-items') && (example.method === 'POST' || example.method === 'PUT')
        ? '\n\n' + highlightJson(input)
        : '');
    const response =
      typeof example.response === 'string' ? escapeHtml(example.response) : highlightJson(example.response);
    const errors = example.errors
      .map(
        ([status, code, message]) =>
          `<li><code>${status} ${code}</code><span>${escapeHtml(String(message))}</span></li>`
      )
      .join('');
    return `<details class="endpoint-detail">
    <summary class="endpoint"><span class="method ${example.method.toLowerCase()}">${example.method}</span><code class="path">${example.path}${isPublic ? ' <small>(public)</small>' : ''}</code><span class="endpoint-description">${example.description}</span><span class="expand-icon" aria-hidden="true"></span></summary>
    <div class="detail-body">
      <div class="example-columns">
        <div><h3>Example request</h3><pre><code>${requestHtml}</code></pre></div>
        <div><h3>Example response (${example.status})</h3><pre><code>${response}</code></pre></div>
      </div>
      ${errors ? `<h3>Error messages</h3><ul class="error-examples">${errors}</ul>` : ''}
    </div>
  </details>`;
  })
  .join('');

export const endpointDetails = {
  styles: `
    .endpoint-detail { border-bottom: 1px solid var(--line); }
    .endpoint-detail summary { grid-template-columns: 82px minmax(0, 1.2fr) minmax(0, 1fr) 16px; cursor: pointer; list-style: none; border-bottom: 0; }
    .endpoint-detail summary::-webkit-details-marker { display: none; }
    .expand-icon::after { content: '+'; font-size: 20px; color: var(--muted); }
    .endpoint-detail[open] .expand-icon::after { content: '−'; }
    .endpoint-detail summary:focus-visible { outline: 2px solid var(--orange); outline-offset: 4px; }
    .endpoint-detail summary > code { font-size: 13px; overflow-wrap: anywhere; }
    .json-key { color: #285d8c; }
    .json-string { color: #32633b; }
    .json-number { color: #95501a; }
    .json-literal { color: #80458b; }
    .json-punctuation { color: #626958; }
    .detail-body { padding-bottom: 24px; }
    .detail-body h3 { margin: 0 0 10px; font-size: 12px; font-weight: 600; }
    .example-columns { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; margin-bottom: 24px; }
    .example-columns pre { margin: 0; padding: 18px; background: #eeeee5; border: 1px solid var(--line); overflow: auto; font-size: 12px; line-height: 1.7; }
    .error-examples { list-style: none; padding: 0; margin: 0; }
    .error-examples li { display: grid; grid-template-columns: 180px minmax(0, 1fr); gap: 16px; padding: 10px 0; font-size: 12px; line-height: 1.7; }
    .error-examples span { color: var(--muted); overflow-wrap: anywhere; }
    @media (max-width: 760px) {
      .example-columns { grid-template-columns: minmax(0, 1fr); }
      .endpoint-detail summary { grid-template-columns: 48px minmax(0, 1fr) 16px; gap: 10px 12px; }
      .endpoint-detail .endpoint-description { grid-column: 2; }
      .expand-icon { grid-column: 3; grid-row: 1 / span 2; align-self: center; }
      .endpoint-detail summary > code { font-size: 12px; }
      .error-examples li { grid-template-columns: 1fr; gap: 4px; }
    }
  `,
  content: `<div class="endpoint-list" aria-label="Available API endpoints">
    ${content}
  </div>`,
};
