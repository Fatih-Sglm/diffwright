import * as vscode from 'vscode';
import { generate } from './generate';
import { openSettings } from './settingsPanel';

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('diffwright.generate', (arg?: unknown) => generate(arg)),
    vscode.commands.registerCommand('diffwright.openSettings', () => openSettings(context))
  );
}

export function deactivate(): void {}
