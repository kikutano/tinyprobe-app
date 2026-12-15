// The response of one endpoint, as Postman shows it: status, time, size, the body formatted and the headers.
// Shared by tinyprobe-app and the VS Code extension (no host API): it reads the ndjson events of `tinyprobe call`.
(function (exports) {
  'use strict';

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function formatDuration(ms) {
    if (ms === null || ms === undefined) return '';
    if (ms < 1) return `${Math.round(ms * 1000)} µs`;
    if (ms < 1000) return `${Math.round(ms)} ms`;
    return `${(ms / 1000).toFixed(2)} s`;
  }

  function formatBytes(bytes) {
    if (bytes === null || bytes === undefined) return '';
    if (bytes < 1000) return `${bytes} B`;
    if (bytes < 1000000) return `${(bytes / 1000).toFixed(1)} KB`;
    return `${(bytes / 1000000).toFixed(1)} MB`;
  }

  /** 2xx ok, 3xx redirect, 4xx client, 5xx server: one color each. */
  function tone(status) {
    if (status < 300) return 'ok';
    if (status < 400) return 'redirect';
    if (status < 500) return 'client';
    return 'server';
  }

  /**
   * What a call gave, from its events: `{ kind: "response", status, reason, durationMs, bytes, headers, body,
   * truncated }`, `{ kind: "error", message }` when no response came, `{ kind: "invalid", messages }` when tinyprobe
   * refused the call (a missing value), or `{ kind: "none" }` before any event.
   */
  function summarize(events) {
    const invalid = events.find(e => e.event === 'invalid');
    if (invalid) return { kind: 'invalid', messages: (invalid.errors ?? []).map(e => e.text ?? e.message ?? String(e)) };
    const done = events.find(e => e.event === 'step_completed');
    if (!done) return { kind: 'none' };
    if (done.response) {
      return {
        kind: 'response',
        status: done.response.status,
        reason: done.response.reason ?? '',
        durationMs: done.duration_ms,
        bytes: done.bytes_received,
        headers: done.response.headers ?? [],
        body: done.response.body ?? '',
        truncated: Boolean(done.response.body_truncated)
      };
    }
    // `failure` is the reason as text (an object in older versions); a variable without a value means nothing was sent.
    const message = (typeof done.failure === 'string' ? done.failure : done.failure?.message) ?? done.error?.message ?? 'No response arrived.';
    if (/^Variable '/.test(message)) return { kind: 'invalid', messages: [message] };
    return { kind: 'error', message };
  }

  /**
   * A JSON value as indented text, keys, strings, numbers and literals each in a span of its own class. `custom(value,
   * indent)` may give the nodes of a value instead.
   */
  function jsonNodes(value, indent, out, custom) {
    const own = custom?.(value, indent);
    if (own) {
      out.push(...own);
      return out;
    }
    const pad = '  '.repeat(indent);
    const push = (text, className) => out.push(className ? element('span', className, text) : document.createTextNode(text));
    if (Array.isArray(value)) {
      if (value.length === 0) return push('[]');
      push('[\n');
      value.forEach((item, i) => {
        push(`${pad}  `);
        jsonNodes(item, indent + 1, out, custom);
        push(i < value.length - 1 ? ',\n' : '\n');
      });
      push(`${pad}]`);
    } else if (value && typeof value === 'object') {
      const keys = Object.keys(value);
      if (keys.length === 0) return push('{}');
      push('{\n');
      keys.forEach((k, i) => {
        push(`${pad}  `);
        push(JSON.stringify(k), 'json-key');
        push(': ');
        jsonNodes(value[k], indent + 1, out, custom);
        push(i < keys.length - 1 ? ',\n' : '\n');
      });
      push(`${pad}}`);
    } else if (typeof value === 'string') {
      push(JSON.stringify(value), 'json-string');
    } else if (typeof value === 'number') {
      push(String(value), 'json-number');
    } else {
      push(String(value), 'json-literal');
    }
    return out;
  }

  /** The JSON object of an error's body, or null. */
  function errorBody(summary) {
    if (summary.status < 400) return null;
    try {
      const body = JSON.parse(summary.body);
      return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
    } catch {
      return null;
    }
  }

  /**
   * What an error says, to show before its body: the title and detail of a problem (RFC 9457) and its `errors` by
   * field, as ASP.NET and others write them: `{ title, detail, errors: [{ field, messages }] }`. Null when it has none.
   */
  function problemOf(summary) {
    const body = errorBody(summary) ?? {};
    const text = value => (typeof value === 'string' && value !== '' ? value : null);
    const fields = body.errors && typeof body.errors === 'object' && !Array.isArray(body.errors) ? Object.entries(body.errors) : [];
    const problem = {
      title: text(body.title),
      detail: text(body.detail),
      errors: fields.map(([field, messages]) => ({ field, messages: [messages].flat().map(m => (typeof m === 'string' ? m : JSON.stringify(m))) }))
    };
    return problem.title || problem.detail || problem.errors.length > 0 ? problem : null;
  }

  function problemNode({ title, detail, errors }) {
    const box = element('div', 'response-lead');
    if (title) box.append(element('strong', null, title));
    if (detail) box.append(element('div', null, detail));
    if (errors.length > 0) {
      const table = element('table', 'response-fields');
      for (const { field, messages } of errors) {
        const row = element('tr');
        const cell = element('td');
        cell.append(...messages.map(m => element('div', null, m)));
        row.append(element('th', null, field || 'body'), cell);
        table.append(row);
      }
      box.append(table);
    }
    return box;
  }

  /**
   * A long member of an error's body (the exception and stack trace of a backend in development) is folded: its size
   * on a button that opens it. By its length, not its name: each framework has its own.
   */
  function folded(value, indent) {
    const length = indent === 1 ? JSON.stringify(value).length : 0;
    if (length < 1000) return null;
    const rest = element('span');
    rest.hidden = true;
    rest.append(' ', ...jsonNodes(value, indent, []));
    const toggle = element('button', 'json-fold', `▸ ${formatBytes(length)}`);
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', () => {
      rest.hidden = !rest.hidden;
      toggle.textContent = `${rest.hidden ? '▸' : '▾'} ${formatBytes(length)}`;
      toggle.setAttribute('aria-expanded', String(!rest.hidden));
    });
    return [toggle, rest];
  }

  /** The body: JSON formatted and colored, anything else as it came. */
  function bodyNode(summary) {
    const pre = element('pre', 'response-body');
    if (summary.body === '') {
      pre.append(element('span', 'response-muted', 'No body.'));
      return pre;
    }
    const error = errorBody(summary);
    try {
      // The errors by field are never folded: they are what one looks for.
      pre.append(...jsonNodes(error ?? JSON.parse(summary.body), 0, [], error ? (value, indent) => (value === error.errors ? null : folded(value, indent)) : undefined));
    } catch {
      pre.textContent = summary.body;
    }
    return pre;
  }

  /**
   * Draws a summary in `root`. Options: `sending` (a request on its way), `onSendAgain` (a button after an error),
   * `hints` (lines that say what to check when no response came), `copy(text)` (the Copy button; none: no button).
   */
  function render(root, summary, options = {}) {
    root.replaceChildren();
    root.className = 'response';
    if (options.sending) {
      root.append(element('div', 'response-empty', 'Sending…'));
      return;
    }
    if (summary.kind === 'none') {
      const empty = element('div', 'response-empty');
      empty.append(element('strong', null, 'No response yet'), element('span', null, 'Press Send to call the endpoint: its status, time, size and body show here.'));
      root.append(empty);
      return;
    }
    if (summary.kind === 'invalid' || summary.kind === 'error') {
      const head = element('div', 'response-head');
      head.append(element('span', 'response-status response-status-none', summary.kind === 'invalid' ? 'Not sent' : 'No response'));
      const box = element('div', 'response-problem');
      const lines = summary.kind === 'invalid' ? summary.messages : [summary.message];
      for (const line of lines) box.append(element('div', 'response-message', line));
      if (summary.kind === 'error' && options.hints?.length) {
        const list = element('ul', 'response-hints');
        for (const hint of options.hints) list.append(typeof hint === 'string' ? element('li', null, hint) : wrapLi(hint));
        box.append(list);
      }
      if (options.onSendAgain) {
        const again = element('button', 'button', 'Send again');
        again.type = 'button';
        again.addEventListener('click', options.onSendAgain);
        box.append(again);
      }
      root.append(head, box);
      return;
    }

    const head = element('div', 'response-head');
    head.append(
      element('span', `response-status response-status-${tone(summary.status)}`, `${summary.status} ${summary.reason}`.trim()),
      element('span', 'response-muted', formatDuration(summary.durationMs)),
      element('span', 'response-muted', formatBytes(summary.bytes)));
    const tabs = element('div', 'response-tabs');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Show');
    const bodyTab = element('button', 'response-tab selected', 'Body');
    const headersTab = element('button', 'response-tab', `Headers · ${summary.headers.length}`);
    tabs.append(bodyTab, headersTab);
    head.append(element('span', 'response-spacer'), tabs);
    if (options.copy) {
      const copy = element('button', 'button small', 'Copy');
      copy.type = 'button';
      copy.addEventListener('click', () => options.copy(summary.body));
      head.append(copy);
    }

    const body = bodyNode(summary);
    const headers = element('table', 'response-headers');
    headers.hidden = true;
    for (const header of summary.headers) {
      const row = element('tr');
      row.append(element('th', null, header.name), element('td', null, header.value));
      headers.append(row);
    }
    for (const [tab, show] of [[bodyTab, body], [headersTab, headers]]) {
      tab.type = 'button';
      tab.setAttribute('aria-pressed', String(tab === bodyTab));
      tab.addEventListener('click', () => {
        for (const [t, s] of [[bodyTab, body], [headersTab, headers]]) {
          t.classList.toggle('selected', t === tab);
          t.setAttribute('aria-pressed', String(t === tab));
          s.hidden = s !== show;
        }
      });
    }
    root.append(head);
    // Where a created resource is, or where a redirect goes.
    const location = summary.status === 201 || (summary.status >= 300 && summary.status < 400) ? summary.headers.find(header => header.name.toLowerCase() === 'location') : null;
    if (location) {
      const lead = element('div', 'response-lead');
      const line = element('div', 'response-muted', 'Location ');
      line.append(element('code', null, location.value));
      lead.append(line);
      root.append(lead);
    }
    const problem = problemOf(summary);
    if (problem) root.append(problemNode(problem));
    root.append(body, headers);
    if (summary.truncated) root.append(element('div', 'response-muted response-note', 'The body is cut: only its first 1 MiB is shown.'));
  }

  function wrapLi(node) {
    const li = element('li');
    li.append(node);
    return li;
  }

  Object.assign(exports, { summarize, problemOf, jsonNodes, render, tone, formatDuration, formatBytes });
})(typeof module === 'object' && module.exports ? module.exports : (globalThis.tinyprobeResponseView = {}));
