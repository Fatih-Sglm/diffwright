import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { spawn } from 'child_process';
import type { GitExtension, Repository } from './git';
import { extractWorkItem, formatWorkItem, buildPrompt, cleanOutput } from './prompt';

async function getGit() {
  const ext = vscode.extensions.getExtension<GitExtension>('vscode.git');
  if (!ext) return undefined;
  const exports = ext.isActive ? ext.exports : await ext.activate();
  return exports.getAPI(1);
}

function pickRepo(repos: Repository[], arg: unknown): Repository | undefined {
  const root = (arg as vscode.SourceControl | undefined)?.rootUri;
  return (root && repos.find(r => r.rootUri.fsPath === root.fsPath)) || repos[0];
}

export async function generate(arg?: unknown): Promise<void> {
  const git = await getGit();
  const repo = git && pickRepo(git.repositories, arg);
  if (!repo) {
    vscode.window.showWarningMessage(vscode.l10n.t('No Git repository found.'));
    return;
  }

  const cfg = vscode.workspace.getConfiguration('diffwright', repo.rootUri);
  // empty string falls back to the contributed default
  const str = (key: string) => cfg.get<string>(key) || (cfg.inspect<string>(key)?.defaultValue ?? '');
  const format = str('format');
  const source = cfg.get<string>('workItem.source', 'branch');
  const pattern = str('workItem.branchPattern') || '(\\d{3,})';
  const template = str('workItem.template') || '#{id}';
  const rules = cfg.get<Record<string, string>>('rules', {});
  const extra = cfg.get<string>('prompt', '');
  const maxLen = cfg.get<number | null>('maxLength', null);
  const maxLength = maxLen && maxLen > 0 ? maxLen : undefined;
  const model = cfg.get<string>('model', '');
  const claudePath = str('claudePath') || 'claude';
  const onEmptyStage = cfg.get<string>('onEmptyStage', 'warn');

  if (!/^[\w.:\[\]-]*$/.test(model)) {
    vscode.window.showErrorMessage(vscode.l10n.t('Invalid "diffwright.model" value: {0}', model));
    return;
  }
  if (claudePath.includes('"')) {
    vscode.window.showErrorMessage(vscode.l10n.t('Invalid "diffwright.claudePath" value: {0}', claudePath));
    return;
  }
  const spawnPath = /\s/.test(claudePath) ? `"${claudePath}"` : claudePath;

  let diff = await repo.diff(true);
  let changes = repo.state.indexChanges;
  if (!diff.trim()) {
    if (onEmptyStage === 'allChanges') {
      diff = await repo.diff(false);
      changes = repo.state.workingTreeChanges;
      // untracked files (Status.UNTRACKED = 7) are not part of `git diff`
      for (const c of changes.filter(c => c.status === 7)) {
        try {
          const content = await fs.promises.readFile(c.uri.fsPath, 'utf8');
          const rel = path.relative(repo.rootUri.fsPath, c.uri.fsPath).split(path.sep).join('/');
          diff += `\n--- /dev/null\n+++ b/${rel}\n` + content.split('\n').map(l => '+' + l).join('\n') + '\n';
        } catch { /* unreadable: skip */ }
      }
    }
    if (!diff.trim()) {
      vscode.window.showWarningMessage(onEmptyStage === 'allChanges'
        ? vscode.l10n.t('There are no changes to describe.')
        : vscode.l10n.t('No staged changes. Stage some files first.'));
      return;
    }
  }
  const files = changes.map(c => path.relative(repo.rootUri.fsPath, c.uri.fsPath).split(path.sep).join('/'));

  let workItemRef: string | undefined;
  if (source !== 'none') {
    let id = extractWorkItem(repo.state.HEAD?.name, pattern);
    if (source === 'ask') {
      const input = await vscode.window.showInputBox({ prompt: vscode.l10n.t('Work item ID (leave empty for none)'), value: id ?? '' });
      if (input === undefined) return;
      id = input.trim() || undefined;
    }
    if (id) workItemRef = formatWorkItem(id, template);
  }

  const prompt = buildPrompt({ format, workItemRef, rules, extra, draft: repo.inputBox.value, maxLength, files, diff });
  const args = ['-p', '--tools', '""', '--no-session-persistence', ...(model ? ['--model', model] : [])];

  await vscode.window.withProgress({ location: vscode.ProgressLocation.SourceControl, title: vscode.l10n.t('Generating commit message...'), cancellable: true }, (_p, token) => new Promise<void>(resolve => {
    const child = spawn(spawnPath, args, { cwd: repo.rootUri.fsPath, shell: true });
    let out = '';
    let err = '';
    let done = false;
    const finish = (fn?: () => void) => { if (!done) { done = true; fn?.(); resolve(); } };
    const fail = (detail: string) => finish(() => vscode.window.showErrorMessage(
      vscode.l10n.t('Could not generate the commit message: {0}', detail) + ' ' + vscode.l10n.t('Check that Claude Code is installed and the "diffwright.claudePath" setting ("{0}") is correct.', claudePath)));

    token.onCancellationRequested(() => finish(() => {
      if (process.platform === 'win32') spawn('taskkill', ['/pid', String(child.pid), '/T', '/F']);
      else child.kill();
    }));
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { err += d; });
    child.on('error', e => fail(e.message));
    child.on('close', code => {
      if (code !== 0) return fail(err.slice(0, 500).trim() || vscode.l10n.t('exit code {0}', String(code)));
      const msg = cleanOutput(out, maxLength);
      if (!msg) return fail(vscode.l10n.t('Claude returned an empty message.'));
      finish(() => { repo.inputBox.value = msg; });
    });
    child.stdin.on('error', () => { /* surfaced via close/error */ });
    child.stdin.end(prompt);
  }));
}
