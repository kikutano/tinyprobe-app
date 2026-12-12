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

  /** A JSON value as indented text, keys, strings, numbers and literals each in a span of its own class. */
  function jsonNodes(value, indent, out) {
    const pad = '  '.repeat(indent);
    const push = (text, className) => out.push(className ? element('span', className, text) : document.createTextNode(text));
    if (Array.isArray(value)) {
      if (value.length === 0) return push('[]');
      push('[\n');
      value.forEach((item, i) => {
        push(`${pad}  `);
        jsonNodes(item, indent + 1, out);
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
        jsonNodes(value[k], indent + 1, out);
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

  /** The body: JSON formatted and colored, anything else as it came. */
  function bodyNode(body) {
    const pre = element('pre', 'response-body');
    if (body === '') {
      pre.append(element('span', 'response-muted', 'No body.'));
      return pre;
    }
    try {
      pre.append(...jsonNodes(JSON.parse(body), 0, []));
    } catch {
      pre.textContent = body;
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

    const body = bodyNode(summary.body);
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
    root.append(head, body, headers);
    if (summary.truncated) root.append(element('div', 'response-muted response-note', 'The body is cut: only its first 1 MiB is shown.'));
  }

  function wrapLi(node) {
    const li = element('li');
    li.append(node);
    return li;
  }

  Object.assign(exports, { summarize, render, tone, formatDuration, formatBytes });
})(typeof module === 'object' && module.exports ? module.exports : (globalThis.tinyprobeResponseView = {}));
