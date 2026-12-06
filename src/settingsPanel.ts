import * as vscode from 'vscode';
import { randomBytes } from 'crypto';

type Scope = 'user' | 'workspace';
type Kind = 'text' | 'textarea' | 'number' | 'select' | 'rules';
interface Field { key: string; kind: Kind; label: string; desc: string; options?: [string, string][] }
interface Section { title: string; fields: Field[] }

const t = vscode.l10n.t;
let panel: vscode.WebviewPanel | undefined;

function sections(): Section[] {
    return [
        { title: t('Message'), fields: [
            { key: 'format', kind: 'textarea', label: t('Format'), desc: t('Instructions describing the commit message format and language.') },
            { key: 'prompt', kind: 'textarea', label: t('Extra prompt'), desc: t('Additional instructions appended to the prompt (e.g. write in Turkish).') },
            { key: 'maxLength', kind: 'number', label: t('Max length'), desc: t('Maximum length of the whole message in characters. Leave empty for no limit.') },
        ] },
        { title: t('Work item'), fields: [
            { key: 'workItem.source', kind: 'select', label: t('Source'), desc: t('Where the work item number comes from.'), options: [['branch', t('From branch name')], ['ask', t('Ask each time')], ['none', t('None')]] },
            { key: 'workItem.branchPattern', kind: 'text', label: t('Branch pattern'), desc: t('Regular expression matched against the branch name; the first group is the work item number.') },
            { key: 'workItem.template', kind: 'text', label: t('Template'), desc: t('How the work item is written in the message; {id} is replaced by the number.') },
        ] },
        { title: t('File rules'), fields: [
            { key: 'rules', kind: 'rules', label: t('Rules'), desc: t('Glob pattern to instruction; changed files are passed to Claude together with these rules.') },
        ] },
        { title: t('Claude'), fields: [
            { key: 'model', kind: 'text', label: t('Model'), desc: t('Model passed to the Claude CLI. Leave empty for the CLI default.') },
            { key: 'claudePath', kind: 'text', label: t('Claude path'), desc: t('Path or command name of the Claude CLI executable.') },
        ] },
        { title: t('Behavior'), fields: [
            { key: 'onEmptyStage', kind: 'select', label: t('When nothing is staged'), desc: t('What to do when there are no staged changes.'), options: [['warn', t('Show a warning')], ['allChanges', t('Use all changes')]] },
        ] },
    ];
}

const KEYS = sections().flatMap(s => s.fields.map(f => f.key));

// Deep equality for JSON-like values (key order independent).
function deepEqual(a: unknown, b: unknown): boolean {
    if (a === b) { return true; }
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) { return false; }
    if (Array.isArray(a) !== Array.isArray(b)) { return false; }
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every(k => deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

function inspect(key: string) {
    return vscode.workspace.getConfiguration('diffwright').inspect<unknown>(key);
}

function loadValues(scope: Scope): Record<string, unknown> {
    const values: Record<string, unknown> = {};
    for (const key of KEYS) {
        const i = inspect(key);
        if (scope === 'user') {
            values[key] = i?.globalValue !== undefined ? i.globalValue : i?.defaultValue;
        } else if (key === 'rules') {
            // object settings merge across scopes: edit only the workspace rows, show user rules as inherited
            values[key] = i?.workspaceValue !== undefined ? i.workspaceValue : {};
        } else {
            values[key] = i?.workspaceValue !== undefined ? i.workspaceValue : i?.globalValue !== undefined ? i.globalValue : i?.defaultValue;
        }
    }
    if (scope === 'workspace') { values.inheritedRules = inspect('rules')?.globalValue ?? {}; }
    return values;
}

async function saveValues(scope: Scope, values: Record<string, unknown>): Promise<void> {
    const config = vscode.workspace.getConfiguration('diffwright');
    const target = scope === 'user' ? vscode.ConfigurationTarget.Global : vscode.ConfigurationTarget.Workspace;
    for (const key of KEYS) {
        if (scope === 'workspace' && key === 'claudePath') { continue; }
        let value = values[key];
        if (key === 'maxLength') {
            const n = value === null || value === '' || value === undefined ? NaN : Number(value);
            value = Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
        } else if (key === 'rules') {
            const rules: Record<string, string> = {};
            for (const [glob, instruction] of Object.entries((value ?? {}) as Record<string, string>)) {
                if (glob.trim()) { rules[glob.trim()] = String(instruction ?? ''); }
            }
            value = rules;
        }
        const i = inspect(key);
        const inherited = scope === 'user' ? i?.defaultValue : key === 'rules' ? {} : i?.globalValue !== undefined ? i.globalValue : i?.defaultValue;
        await config.update(key, deepEqual(value, inherited) ? undefined : value, target);
    }
}

export function openSettings(context: vscode.ExtensionContext): void {
    if (panel) { panel.reveal(); return; }
    panel = vscode.window.createWebviewPanel('diffwright.settings', t('Diffwright Settings'), vscode.ViewColumn.Active, { enableScripts: true });
    panel.onDidDispose(() => { panel = undefined; }, null, context.subscriptions);
    const post = (scope: Scope) => panel?.webview.postMessage({ type: 'values', scope, values: loadValues(scope) });
    panel.webview.onDidReceiveMessage(async (msg: { type: string; scope: Scope; values?: Record<string, unknown> }) => {
        if (msg.type === 'load') {
            post(msg.scope);
        } else if (msg.type === 'save' && msg.values) {
            // autosave: no reload on success, so the field being typed in keeps focus
            try {
                await saveValues(msg.scope, msg.values);
                panel?.webview.postMessage({ type: 'saved' });
            } catch (e) {
                vscode.window.showErrorMessage(t('Could not save settings: {0}', e instanceof Error ? e.message : String(e)));
                post(msg.scope);
            }
        }
    }, null, context.subscriptions);
    panel.webview.html = html(panel.webview.cspSource);
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function renderField(f: Field): string {
    const id = 'f_' + f.key.replace('.', '_');
    let control: string;
    if (f.kind === 'textarea') {
        control = `<textarea id="${id}" data-key="${f.key}" rows="5"></textarea>`;
    } else if (f.kind === 'select') {
        control = `<select id="${id}" data-key="${f.key}">${(f.options ?? []).map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select>`;
    } else if (f.kind === 'number') {
        control = `<input id="${id}" data-key="${f.key}" type="number" min="1" step="1" />`;
    } else if (f.kind === 'rules') {
        control = `<table id="rules" data-key="rules"><thead><tr><th>${esc(t('Glob'))}</th><th>${esc(t('Instruction'))}</th><th></th></tr></thead><tbody></tbody></table>`
            + `<button type="button" id="addRule" class="secondary">${esc(t('Add rule'))}</button>`;
    } else {
        control = `<input id="${id}" data-key="${f.key}" type="text" />`;
    }
    const note = f.key === 'claudePath' ? `<div class="desc" id="claudePathNote" hidden>${esc(t('Only configurable in user settings'))}</div>` : '';
    return `<div class="field"><label for="${id}">${esc(f.label)}</label>${control}<div class="desc">${esc(f.desc)}</div>${note}</div>`;
}

function html(cspSource: string): string {
    const nonce = randomBytes(16).toString('hex');
    const body = sections().map(s => `<section><h2>${esc(s.title)}</h2>${s.fields.map(renderField).join('')}</section>`).join('');
    const strings = JSON.stringify({ glob: t('e.g. src/**/*.ts'), instruction: t('Instruction for Claude'), remove: t('Remove'), inherited: t('inherited from user settings'), saved: t('Saved') }).replace(/</g, '\\u003c');
    return `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
<style nonce="${nonce}">
body { font-family: var(--vscode-font-family); font-size: var(--vscode-font-size); color: var(--vscode-foreground); padding: 16px 24px; max-width: 760px; }
h1 { font-size: 1.5em; font-weight: 600; margin: 0 0 12px; }
h2 { font-size: 1.1em; font-weight: 600; margin: 24px 0 8px; padding-bottom: 4px; border-bottom: 1px solid var(--vscode-panel-border); }
.field { margin: 12px 0; }
label { display: block; font-weight: 600; margin-bottom: 4px; }
.desc { color: var(--vscode-descriptionForeground); margin-top: 4px; font-size: 0.92em; }
input, textarea, select { box-sizing: border-box; width: 100%; padding: 4px 6px; color: var(--vscode-input-foreground); background: var(--vscode-input-background); border: 1px solid var(--vscode-input-border, transparent); border-radius: 2px; font-family: inherit; font-size: inherit; }
textarea { font-family: var(--vscode-editor-font-family); resize: vertical; }
select { background: var(--vscode-dropdown-background); color: var(--vscode-dropdown-foreground); border-color: var(--vscode-dropdown-border); }
input:focus, textarea:focus, select:focus { outline: 1px solid var(--vscode-focusBorder); outline-offset: -1px; }
table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
th { text-align: left; font-weight: 600; padding: 2px 4px; }
td { padding: 2px 4px; }
td:first-child { width: 35%; } td:last-child { width: 1%; white-space: nowrap; }
tr.inherited { opacity: 0.6; }
button { padding: 4px 12px; border: 1px solid var(--vscode-button-border, transparent); border-radius: 2px; cursor: pointer; font-family: inherit; font-size: inherit; color: var(--vscode-button-foreground); background: var(--vscode-button-background); }
button:hover { background: var(--vscode-button-hoverBackground); }
button.secondary { color: var(--vscode-button-secondaryForeground); background: var(--vscode-button-secondaryBackground); }
button.secondary:hover { background: var(--vscode-button-secondaryHoverBackground); }
.bar { display: flex; gap: 12px; align-items: center; margin-bottom: 8px; }
.bar select { width: auto; }
</style></head><body>
<h1>${esc(t('Diffwright Settings'))}</h1>
<div class="bar"><label for="scope" style="margin:0">${esc(t('Save to'))}</label>
<select id="scope"><option value="user">${esc(t('User'))}</option><option value="workspace"${(vscode.workspace.workspaceFolders?.length ?? 0) === 0 ? ' disabled' : ''}>${esc(t('Workspace'))}</option></select>
<span id="status" class="desc" style="margin:0"></span></div>
${body}
<script nonce="${nonce}">
const vscode = acquireVsCodeApi();
const S = ${strings};
const scopeEl = document.getElementById('scope');
const tbody = document.querySelector('#rules tbody');
function addRow(glob, instruction, inherited) {
  const tr = document.createElement('tr');
  if (inherited) tr.className = 'inherited';
  for (const [v, ph] of [[glob, S.glob], [instruction, S.instruction]]) {
    const td = document.createElement('td'), i = document.createElement('input');
    i.type = 'text'; i.value = v; i.placeholder = ph; i.disabled = !!inherited; td.appendChild(i); tr.appendChild(td);
  }
  const td = document.createElement('td');
  if (inherited) { td.className = 'desc'; td.textContent = S.inherited; }
  else { const b = document.createElement('button'); b.type = 'button'; b.className = 'secondary'; b.textContent = S.remove; b.onclick = () => { tr.remove(); save(); }; td.appendChild(b); }
  tr.appendChild(td); tbody.appendChild(tr);
}
document.getElementById('addRule').onclick = () => addRow('', '');
function fields() { return document.querySelectorAll('[data-key]:not(table)'); }
const statusEl = document.getElementById('status');
let statusTimer;
window.addEventListener('message', e => {
  if (e.data.type === 'saved') {
    statusEl.textContent = S.saved;
    clearTimeout(statusTimer); statusTimer = setTimeout(() => statusEl.textContent = '', 1500);
    return;
  }
  if (e.data.type !== 'values') return;
  const v = e.data.values;
  fields().forEach(el => { const x = v[el.dataset.key]; el.value = x === null || x === undefined ? '' : x; });
  const ws = e.data.scope === 'workspace';
  document.getElementById('f_claudePath').disabled = ws;
  document.getElementById('claudePathNote').hidden = !ws;
  tbody.innerHTML = '';
  Object.entries(v.inheritedRules || {}).forEach(([g, i]) => addRow(g, i, true));
  Object.entries(v.rules || {}).forEach(([g, i]) => addRow(g, i));
});
function load() { vscode.postMessage({ type: 'load', scope: scopeEl.value }); }
scopeEl.onchange = load;
function save() {
  const values = {};
  fields().forEach(el => { values[el.dataset.key] = el.value; });
  if (values.maxLength === '') values.maxLength = null; else values.maxLength = Number(values.maxLength);
  values.rules = {};
  tbody.querySelectorAll('tr:not(.inherited)').forEach(tr => { const i = tr.querySelectorAll('input'); if (i[0].value.trim()) values.rules[i[0].value.trim()] = i[1].value; });
  vscode.postMessage({ type: 'save', scope: scopeEl.value, values });
}
// selects save at once; typing saves 500 ms after the last keystroke
let saveTimer;
document.body.addEventListener('change', e => { if (e.target !== scopeEl) { clearTimeout(saveTimer); save(); } });
document.body.addEventListener('input', e => { if (e.target !== scopeEl && e.target.tagName !== 'SELECT') { clearTimeout(saveTimer); saveTimer = setTimeout(save, 500); } });
load();
</script></body></html>`;
}
