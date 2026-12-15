// The response view (web/shared/response-view.js): what a call gave, read from its ndjson events.
const test = require('node:test');
const assert = require('node:assert');
const view = require('../web/shared/response-view.js');

test('a response: status, reason, time, size, headers and body', () => {
  const summary = view.summarize([
    { event: 'run_started' },
    { event: 'step_completed', status: 200, duration_ms: 18.4, bytes_received: 1100,
      response: { status: 200, reason: 'OK', headers: [{ name: 'Content-Type', value: 'application/json' }], body: '{"total":8}', body_truncated: false } }
  ]);
  assert.deepEqual(summary, {
    kind: 'response', status: 200, reason: 'OK', durationMs: 18.4, bytes: 1100,
    headers: [{ name: 'Content-Type', value: 'application/json' }], body: '{"total":8}', truncated: false
  });
});

test('no response: the reason tinyprobe gives; a variable without a value was never sent', () => {
  const refused = view.summarize([{ event: 'step_completed', status: null, response: null, failure: 'Connection refused (localhost:5180)' }]);
  const variable = view.summarize([{ event: 'step_completed', status: null, response: null, failure: "Variable 'token' is not defined." }]);
  assert.deepEqual(refused, { kind: 'error', message: 'Connection refused (localhost:5180)' });
  assert.deepEqual(variable, { kind: 'invalid', messages: ["Variable 'token' is not defined."] });
});

test('a call refused before sending, and nothing yet', () => {
  assert.deepEqual(view.summarize([{ event: 'invalid', errors: [{ text: 'command line: missing value for password' }] }]),
    { kind: 'invalid', messages: ['command line: missing value for password'] });
  assert.deepEqual(view.summarize([]), { kind: 'none' });
});

test('status colors, times and sizes as people read them', () => {
  assert.deepEqual([200, 204, 301, 404, 422, 500].map(view.tone), ['ok', 'ok', 'redirect', 'client', 'client', 'server']);
  assert.deepEqual([0.4, 18.4, 1534].map(view.formatDuration), ['400 µs', '18 ms', '1.53 s']);
  assert.deepEqual([512, 1100, 2500000].map(view.formatBytes), ['512 B', '1.1 KB', '2.5 MB']);
});

test('what an error says: the title, the detail and the errors by field, before its body', () => {
  const problem = (status, body) => view.problemOf({ status, body: typeof body === 'string' ? body : JSON.stringify(body) });
  assert.deepEqual(problem(422, { title: 'One or more validation errors occurred.', status: 422, errors: { price: ['The price is above 0.'], category: 'Unknown.' } }), {
    title: 'One or more validation errors occurred.', detail: null,
    errors: [{ field: 'price', messages: ['The price is above 0.'] }, { field: 'category', messages: ['Unknown.'] }]
  });
  assert.deepEqual(problem(404, { title: 'Product not found', detail: 'No product has the id 9.' }), { title: 'Product not found', detail: 'No product has the id 9.', errors: [] });
  // Nothing to say before the body: another shape, a list, a text, or not an error.
  assert.equal(problem(400, { message: 'no' }), null);
  assert.equal(problem(400, [1]), null);
  assert.equal(problem(500, '<h1>Error</h1>'), null);
  assert.equal(problem(200, { title: 'A book', detail: 'Its plot' }), null);
});
