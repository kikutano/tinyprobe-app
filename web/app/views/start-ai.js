// The way in (M8-2): a folder without tinyprobe files asks the user's coding agent to create the project, with the
// tinyprobe MCP and its guide. Writing endpoints by hand stays one click away.
import { h, projectName, projectPath, showMessage, state } from '../base.js';
import { select } from '../render.js';

// The agent picked in the tabs, while the page is open.
let picked = 'claude';

// The project's folder is written out: a terminal opens in the home folder, and Claude Code keeps an MCP server added
// with `claude mcp add` for the folder it ran in, so run from there the tools were missing in the project (2026-12-13).
const agents = project => {
  const folder = /^[\w@%+=:,./\\-]+$/.test(project) ? project : `"${project}"`;
  return [
    {
      id: 'claude', label: 'Claude Code',
      how: 'In a terminal: go to the project, add the tinyprobe tools there (Claude Code keeps them per folder), and start Claude Code in it.',
      snippet: `cd ${folder}\nclaude mcp add tinyprobe -- tinyprobe mcp\nclaude`
    },
    {
      id: 'vscode', label: 'VS Code (Copilot)',
      how: `Open ${project} in VS Code. With the tinyprobe extension, Copilot gets the tinyprobe tools on its own; without it, add this to .vscode/mcp.json in the project:`,
      snippet: '{\n  "servers": {\n    "tinyprobe": { "type": "stdio", "command": "tinyprobe", "args": ["mcp"] }\n  }\n}'
    },
    {
      id: 'cursor', label: 'Cursor', how: `Open ${project} in Cursor and add this to .cursor/mcp.json in the project:`,
      snippet: '{\n  "mcpServers": {\n    "tinyprobe": { "command": "tinyprobe", "args": ["mcp"] }\n  }\n}'
    }
  ];
};

export const PROMPT = 'This is my backend. Create the tinyprobe project for it: read `tinyprobe guide` first, then write the endpoints and the workflows in tinyprobe/, and check them with the tinyprobe tools until every workflow passes.';

/** No API file, workflow or sequence, valid or not: nothing of tinyprobe in the folder yet. */
export function isEmptyFolder() {
  const m = state.model;
  return Boolean(m) && m.apis.length === 0 && m.workflows.length === 0 && m.sequences.length === 0 && m.invalid.length === 0;
}

function copyText(value, what) {
  navigator.clipboard?.writeText(value).then(() => showMessage(`${what} copied.`, 'info'), () => showMessage('The browser did not let the page copy it: select the text and copy it.'));
}

export function aiStartView() {
  const list = agents(projectPath(state.root));
  const agent = list.find(a => a.id === picked) ?? list[0];
  const folder = projectName(state.root);
  const step = (number, title) => h('h2', null, h('span', { class: 'step-number', 'aria-hidden': 'true' }, number), title);
  return h('div', { class: 'ai-start' },
    h('span', { class: 'eyebrow' }, 'Start here'),
    h('h1', null, 'Use AI to build the collection'),
    h('p', { class: 'lead' }, `${folder} has no endpoints yet. Your coding agent reads the backend and writes the collection for you, in tinyprobe/: the endpoints, ready to send from here, and the workflows that check them. Three steps:`),
    h('section', { class: 'card card-first' },
      step('1', 'Connect tinyprobe to your agent'),
      h('div', { class: 'tabs', role: 'group', 'aria-label': 'Your agent' }, list.map(a => h('button', {
        type: 'button', class: `tab${a.id === agent.id ? ' selected' : ''}`, 'aria-pressed': String(a.id === agent.id),
        onclick: () => { picked = a.id; select({ kind: 'start' }); }
      }, a.label))),
      h('p', null, agent.how),
      h('div', { class: 'copy-row' }, h('pre', { class: 'code-block' }, agent.snippet),
        h('button', { type: 'button', class: 'button small', onclick: () => copyText(agent.snippet, 'The setup is') }, 'Copy'))),
    h('section', { class: 'card' },
      step('2', 'Give it this prompt'),
      h('div', { class: 'copy-row' }, h('div', { class: 'prompt' }, PROMPT),
        h('button', { type: 'button', class: 'button primary', onclick: () => copyText(PROMPT, 'The prompt is') }, 'Copy'))),
    h('section', { class: 'card card-dashed' },
      step('3', 'Come back here'),
      h('span', null, 'The endpoints show up as soon as the files exist: the app reads the folder again when you come back to this window, or with ↻.')),
    h('p', { class: 'aside' }, 'Prefer to start by hand? ',
      h('button', { type: 'button', class: 'link', onclick: () => select({ kind: 'new' }) }, '+ New endpoint'),
      '  ·  Just looking? ',
      h('a', { class: 'link', href: 'https://github.com/kikutano/tinyprobe-playground', target: '_blank', rel: 'noreferrer' }, 'Try it on the shop of tinyprobe-playground')));
}
