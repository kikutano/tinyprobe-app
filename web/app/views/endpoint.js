// An endpoint, as Postman and Bruno show one (M8-2): the request (method, URL, ▶ Send), its values, headers, body
// and auth in tabs, and its last response under it. Sent with tinyprobe call.
import { baseName, envFile, h, nodes, recall, remember, responseView, showMessage, state, withPlaceholders } from '../base.js';
import { select } from '../render.js';
import { responseKey, sendEndpoint } from '../runs.js';
import { describeAuthSet, endpointGlobals, saveFromResponse, savers, whereFrom, writtenFile } from '../globals.js';
import { deleteBlock } from './editor.js';

// The tab open on each endpoint, while the page is open.
const openTabs = new Map();

export function endpointView({ file, name }) {
  const api = state.model.apis.find(a => a.path === file);
  const endpoint = api?.endpoints.find(e => e.name === name);
  if (!endpoint) return null;

  const key = `args:${state.root}:${file}:${name}`;
  const saved = recall(key, {});
  // The values are grouped as Postman and Bruno show them (M8-3): the path's, the query's, then the others, each in
  // the order of the file (a required one is marked with *, not moved first).
  const declared = new Map(endpoint.params.map(p => [p.name, p]));
  // What the environment defines (baseUrl, token) is folded away; what it does not is a value to fill in.
  const fromEnvironment = new Set(state.variables);
  // A global variable (saved, or saved by some endpoint) is not a value to fill in either.
  const known = savers();
  const isGlobal = n => state.info.globals && (n in state.globals || known.has(n));
  const toFill = n => declared.has(n) || (!fromEnvironment.has(n) && !isGlobal(n));
  const pathNames = placeholders(endpoint.path).filter(toFill);
  // A query value comes only from the call or a param's default, never from the environment: all are shown.
  const queryNames = (endpoint.query ?? []).filter(n => n && !pathNames.includes(n));
  const placed = new Set([...pathNames, ...queryNames]);
  const valueParams = endpoint.params.filter(p => !placed.has(p.name));
  const rest = (endpoint.arguments ?? []).filter(n => !placed.has(n) && !declared.has(n));
  const free = rest.filter(n => !fromEnvironment.has(n) && !isGlobal(n));
  const others = rest.filter(n => fromEnvironment.has(n) && !isGlobal(n));
  const globalArgs = rest.filter(isGlobal);
  const fallbackOf = n => {
    const value = declared.get(n)?.default;
    return value === null || value === undefined ? null : JSON.stringify(value);
  };

  const inputs = new Map();
  // `current` (with `source`): the value used when the field is left empty, from the environment or a global
  // variable, shown in grey so it is seen without becoming a value typed (which would stay when the environment
  // changes). Secrets show as dots.
  const field = (argument, { required = false, fallback = null, hint = null, current = undefined, source = null } = {}) => {
    const id = `arg-${argument}`;
    const shown = current === undefined ? null
      : envFile.isSecretName(argument) ? '••••••••'
      : typeof current === 'string' ? current : JSON.stringify(current);
    const input = h('input', { class: 'input mono', id, name: argument, value: saved[argument] ?? '', placeholder: fallback ?? shown ?? (required ? 'required' : ''), autocomplete: 'off', spellcheck: 'false' });
    inputs.set(argument, { input, required });
    return [
      h('label', { for: id }, argument, required ? h('span', { class: 'required', 'aria-label': 'required' }, '*') : null),
      h('div', { class: 'field' }, input, fallback !== null ? h('span', { class: 'default' }, 'default') : source ? h('span', { class: 'default' }, source) : null),
      hint ? h('div', { class: 'hint' }, hint) : null
    ];
  };

  // The values are kept as they are typed, not only when sent: the view is drawn again when the window comes back
  // to the front (the folder may have changed) or when another endpoint is opened and this one again.
  const typed = () => Object.fromEntries([...inputs].filter(([, { input }]) => input.value !== '').map(([argument, { input }]) => [argument, input.value]));

  const section = (title, note, rows) => rows.length === 0 ? null : h('div', { class: 'param-section' },
    h('div', { class: 'param-title' }, h('span', null, title), note ? h('span', { class: 'aside' }, note) : null),
    h('div', { class: 'form' }, rows));
  const fillable = pathNames.length + queryNames.length + valueParams.length + free.length;
  // A path without its value cannot be sent: a placeholder of the path is required even when it is not declared.
  const pathRows = pathNames.flatMap(n => field(n, { required: declared.get(n)?.required ?? fallbackOf(n) === null, fallback: fallbackOf(n) }));
  const queryRows = queryNames.flatMap(n => field(n, { required: declared.get(n)?.required ?? false, fallback: fallbackOf(n) }));
  const valueRows = [
    ...valueParams.flatMap(p => field(p.name, { required: p.required, fallback: fallbackOf(p.name) })),
    ...free.flatMap(n => field(n, { hint: state.environment ? `not in ${baseName(state.environment)}: fill it in` : 'no environment picked: fill it in, or pick one at the top' }))
  ];
  const clear = h('button', { type: 'button', class: 'link', onclick: () => {
    for (const { input } of inputs.values()) input.value = '';
    form.dispatchEvent(new Event('input'));
  } }, 'Clear the values');
  const paramsPanel = h('div', { class: 'tab-pane' },
    fillable > 0
      ? [section('Path', null, pathRows), section('Query', 'sent only when filled in', queryRows), section(pathRows.length + queryRows.length > 0 ? 'Other values' : 'Values', null, valueRows)]
      : h('p', { class: 'aside' }, 'This endpoint takes no values: send it as it is.'),
    // Open when one of its values was typed, so a value drawn again is not hidden.
    others.length > 0 ? h('details', { class: 'more', open: others.some(n => saved[n] !== undefined && saved[n] !== '') },
      h('summary', null, `From ${baseName(state.environment)}: ${others.join(', ')} (fill in to override)`),
      h('div', { class: 'form' }, others.flatMap(n => field(n, { current: state.variableValues.get(n), source: baseName(state.environment) })))) : null,
    globalArgs.length > 0 ? h('details', { class: 'more', open: globalArgs.some(n => saved[n] !== undefined && saved[n] !== '') },
      h('summary', null, `Global variables: ${globalArgs.join(', ')} (fill in to override)`),
      h('div', { class: 'form' }, globalArgs.flatMap(n => field(n, { current: state.globals[n]?.value, source: 'global' })))) : null,
    fillable > 0 ? h('p', { class: 'aside params-foot' }, 'Values are read like YAML: 42 is a number, true a boolean, "42" a string.', clear) : null);

  const headersPanel = h('div', { class: 'tab-pane' }, (endpoint.headers ?? []).length > 0
    ? h('table', { class: 'value-table' }, endpoint.headers.map(header => h('tr', null, h('th', null, header.name), h('td', null, withPlaceholders(header.value)))))
    : h('p', { class: 'aside' }, endpoint.basic_auth || endpoint.oauth2 ? 'No headers but the Authorization of the auth set (see Auth).' : 'No headers.'));

  const bodyPanel = h('div', { class: 'tab-pane' }, bodyOf(endpoint));

  const authTab = h('button', { type: 'button', class: 'tab' }, 'Auth');
  const authPanel = h('div', { class: 'tab-pane' }, h('p', { class: 'aside' }, 'No auth set: the request is sent without credentials.'));
  fillAuth(file, endpoint, authTab, authPanel);

  // The number of values typed, on the tab: seen from the other tabs too.
  const paramsTab = h('button', { type: 'button', class: 'tab' }, 'Params');
  const countValues = () => {
    const count = Object.keys(typed()).length;
    paramsTab.textContent = count > 0 ? `Params · ${count}` : 'Params';
    clear.hidden = count === 0;
  };
  const tabs = [['params', paramsTab, paramsPanel], ['headers', h('button', { type: 'button', class: 'tab' }, (endpoint.headers ?? []).length > 0 ? `Headers · ${endpoint.headers.length}` : 'Headers'), headersPanel],
    ['body', h('button', { type: 'button', class: 'tab' }, 'Body'), bodyPanel], ['auth', authTab, authPanel]];
  const show = id => {
    openTabs.set(responseKey(file, name), id);
    for (const [tabId, tab, pane] of tabs) {
      tab.classList.toggle('selected', tabId === id);
      tab.setAttribute('aria-pressed', String(tabId === id));
      pane.hidden = tabId !== id;
    }
  };
  for (const [tabId, tab] of tabs) tab.addEventListener('click', () => show(tabId));
  show(openTabs.get(responseKey(file, name)) ?? 'params');

  // Where the request goes, the placeholders resolved as tinyprobe would: what was typed, a global variable, the
  // environment, a param's default. Drawn again as values are typed.
  const resolved = h('div', { class: 'resolved' });
  const drawResolved = () => resolved.replaceChildren(...resolvedLine(endpoint, typed()));
  drawResolved();
  countValues();

  const form = h('form', { class: 'endpoint-form', oninput: () => { remember(key, typed()); drawResolved(); countValues(); }, onsubmit: event => {
    event.preventDefault();
    const values = typed();
    const missing = [];
    for (const [argument, { input, required }] of inputs) {
      input.classList.remove('invalid');
      if (input.value === '' && required) {
        missing.push(argument);
        input.classList.add('invalid');
      }
    }
    remember(key, values);
    if (missing.length > 0) {
      show('params');
      showMessage(`Fill in ${missing.join(', ')}: ${missing.length === 1 ? 'it is' : 'they are'} required.`);
      inputs.get(missing[0]).input.focus();
      return;
    }
    sendEndpoint(file, endpoint, values);
  } },
    h('div', { class: 'request-bar' },
      h('div', { class: 'request-url' }, h('span', { class: `verb verb-${endpoint.method}` }, endpoint.method), h('span', { class: 'mono' }, withPlaceholders(`${endpoint.base_url ?? ''}${endpoint.path}`))),
      h('button', { type: 'submit', class: 'button primary send' }, '▶ Send')),
    resolved,
    endpointGlobals(file, endpoint, globalArgs, sendFromElsewhere),
    h('div', { class: 'tabs', role: 'group', 'aria-label': 'Request' }, tabs.map(([, tab]) => tab)),
    tabs.map(([, , pane]) => pane));

  // The last response of this endpoint, kept while the page is open.
  const last = state.responses.get(responseKey(file, name));
  const summary = last?.problem ? { kind: 'error', message: last.problem } : responseView.summarize(last?.events ?? []);
  const response = h('section', { 'aria-label': 'Response' });
  responseView.render(response, summary, {
    sending: Boolean(last?.sending),
    onSendAgain: () => form.requestSubmit(),
    hints: hintsFor(endpoint, saved),
    copy: text => navigator.clipboard?.writeText(text).then(() => showMessage('The body is copied.', 'info'), () => showMessage('The browser did not let the page copy it.'))
  });
  const save = summary.kind === 'response' && summary.status >= 200 && summary.status < 300 && summary.body ? saveFromResponse(file, endpoint, summary.body) : null;

  return h('div', { class: 'endpoint' },
    h('div', { class: 'title-row' }, h('h1', null, endpoint.name), h('span', { class: 'where-inline' }, file),
      state.info.editing ? h('span', { class: 'spacer' }) : null,
      state.info.editing ? h('div', { class: 'title-actions' },
        h('button', { type: 'button', class: 'button small', onclick: () => select({ kind: 'edit-endpoint', file, name }) }, 'Edit'),
        h('button', { type: 'button', class: 'button small', onclick: () => select({ kind: 'yaml', file, block: { kind: 'endpoint', name }, back: { kind: 'endpoint', file, name } }) }, 'YAML'),
        h('button', { type: 'button', class: 'button small', onclick: () => deleteBlock(file, 'endpoint', name, `the endpoint ${name}`, () => select({ kind: 'home' })) }, 'Delete')) : null),
    form, response, save);
}

/** The URL with its placeholders resolved, and where each value comes from: "Sends http://… · baseUrl from env.yaml". */
function resolvedLine(endpoint, typed) {
  const sources = [];
  const missing = [];
  // A value typed may hold placeholders itself (`${admin_email}`): they are resolved once, as tinyprobe does.
  const fill = (text, typedToo = true) => String(text ?? '').replace(/\$\{([^}]+)\}/g, (whole, name) => {
    if (name.startsWith('$')) return whole;
    const param = endpoint.params.find(p => p.name === name);
    let value;
    let from;
    if (typedToo && typed[name] !== undefined) [value, from] = [fill(typed[name], false), 'typed'];
    else if (state.info.globals && state.globals[name]) [value, from] = [state.globals[name].value, 'global variable'];
    else if (state.variableValues.has(name)) [value, from] = [state.variableValues.get(name), `from ${baseName(state.environment)}`];
    else if (param && param.default !== null && param.default !== undefined) [value, from] = [param.default, 'default'];
    if (value === undefined) {
      missing.push(name);
      return whole;
    }
    if (!sources.some(s => s.name === name)) sources.push({ name, from });
    return typeof value === 'string' ? value : JSON.stringify(value);
  });
  const base = fill(endpoint.base_url);
  const path = fill(endpoint.path);
  // The query in the order of the file, with what was typed or a param's default; encoded as tinyprobe shows it.
  const query = (endpoint.query ?? []).flatMap(name => {
    const param = endpoint.params.find(p => p.name === name);
    const value = typed[name] !== undefined ? fill(typed[name], false) : param?.default ?? undefined;
    if (value === undefined || value === null) return [];
    const text = typeof value === 'string' ? value : JSON.stringify(value);
    return [`${encodeQuery(name)}=${encodeQuery(text)}`];
  });
  const url = (base.endsWith('/') && path.startsWith('/') ? base + path.slice(1) : base + path) + (query.length > 0 ? `?${query.join('&')}` : '');
  return nodes('Sends ', h('span', { class: 'mono' }, url),
    sources.filter(s => s.from !== 'typed').flatMap(s => [' · ', h('span', { class: 'mono placeholder' }, s.name), ` ${s.from}`]),
    missing.length > 0 ? ` · ${missing.join(', ')} still to fill in` : null);
}

/** A query name or value as tinyprobe reports it: `&`, `=`, `#` encoded, spaces left readable. */
const encodeQuery = text => encodeURIComponent(text).replaceAll('%20', ' ');

/** The names of the `${…}` of a text, in order, once each; tinyprobe's own (`${$uuid}`) left out. */
function placeholders(text) {
  return [...new Set([...String(text ?? '').matchAll(/\$\{([^}]+)\}/g)].map(m => m[1]).filter(n => !n.startsWith('$')))];
}

/** The body as written in the API file, its placeholders colored; form and multipart fields one per line. */
function bodyOf(endpoint) {
  if (endpoint.body !== null && endpoint.body !== undefined) {
    const text = typeof endpoint.body === 'string' ? endpoint.body : JSON.stringify(endpoint.body, null, 2);
    return h('pre', { class: 'code-block' }, withPlaceholders(text));
  }
  const fields = endpoint.form ?? endpoint.multipart;
  if (fields?.length) {
    return h('table', { class: 'value-table' }, fields.map(f => h('tr', null, h('th', null, f.name), h('td', null, f.file ? ['file ', withPlaceholders(f.file)] : withPlaceholders(f.value ?? '')))));
  }
  return h('p', { class: 'aside' }, 'No body.');
}

/** The Auth tab: the auth set of the endpoint, what it sends and where its values come from. */
function fillAuth(file, endpoint, tab, pane) {
  if (!state.info.editing) return;
  writtenFile(file).then(source => {
    const written = source.inspect?.source;
    const local = endpoint.import_name ? endpoint.name.slice(endpoint.import_name.length + 1) : endpoint.name;
    const sets = [written?.endpoints?.[local]?.auth ?? []].flat().filter(Boolean);
    tab.textContent = `Auth · ${sets.length > 0 ? sets.join(', ') : 'none'}`;
    if (sets.length === 0) return;
    const sends = sets.map(set => describeAuthSet(written?.auth?.[set])).filter(Boolean).join(', ');
    const names = [...new Set([...sends.matchAll(/\$\{([^}$]+)\}/g)].map(m => m[1]))];
    pane.replaceChildren(...nodes(
      h('div', null, 'Auth set ', h('strong', null, sets.join(', ')), sends ? [' · sends ', ...withPlaceholders(sends)] : null),
      names.length > 0 ? h('div', { class: 'aside' }, names.map(whereFrom).join(' · ')) : null));
  }).catch(() => {});
}

/** What to check when no response came: the backend, and where the base URL points (the value typed, if any). */
function hintsFor(endpoint, typed) {
  const hints = ['Is the backend running? Start it, then send again.'];
  const variable = /^\$\{([^}]+)\}/.exec(endpoint.base_url ?? '')?.[1];
  if (variable && typed[variable] !== undefined && typed[variable] !== '') {
    hints.push(h('span', null, h('span', { class: 'mono placeholder' }, variable), ' is ', h('span', { class: 'mono' }, typed[variable]),
      ', typed in Params: is that where the backend listens?'));
  } else if (variable && state.variableValues.has(variable)) {
    hints.push(h('span', null, h('span', { class: 'mono placeholder' }, variable), ' is ', h('span', { class: 'mono' }, state.variableValues.get(variable)),
      ` in ${baseName(state.environment)}: is that where the backend listens? `,
      h('button', { type: 'button', class: 'link', onclick: () => select({ kind: 'environment' }) }, 'Edit the environment')));
  }
  return hints;
}

/**
 * ▶ Call <endpoint> from the globals box of another endpoint: with the values last typed in its form; when one it
 * needs is missing, its form is opened instead, to fill it in there.
 */
function sendFromElsewhere(file, endpoint) {
  const saved = recall(`args:${state.root}:${file}:${endpoint.name}`, {});
  const missing = (endpoint.params ?? []).filter(p => p.required && (saved[p.name] === undefined || saved[p.name] === ''));
  if (missing.length > 0) {
    select({ kind: 'endpoint', file, name: endpoint.name });
    showMessage(`Fill in ${missing.map(p => p.name).join(', ')} and send ${endpoint.name}: it saves the global variables.`, 'info');
    return;
  }
  sendEndpoint(file, endpoint, saved);
}
