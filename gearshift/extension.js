const vscode = require('vscode');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

function nonce() {
  return crypto.randomBytes(16).toString('hex');
}

function getTargetTerminal() {
  const config = vscode.workspace.getConfiguration('gearshift');
  const terminalName = config.get('terminalName');

  if (terminalName) {
    const named = vscode.window.terminals.find(t => t.name === terminalName);
    if (named) return named;
  }
  return vscode.window.activeTerminal || vscode.window.terminals[0] || null;
}

function sendToTerminal(commandText) {
  const config = vscode.workspace.getConfiguration('gearshift');
  const pressEnter = config.get('pressEnter');
  const terminal = getTargetTerminal();

  if (!terminal) {
    vscode.window.showWarningMessage(
      'GearShift: no terminal found. Open the terminal running Claude Code first (or set "gearshift.terminalName" in settings).'
    );
    return;
  }

  terminal.show(true);
  terminal.sendText(commandText, pressEnter);
}

function activate(context) {
  let panel;

  context.subscriptions.push(
    vscode.commands.registerCommand('gearshift.open', () => {
      if (panel) {
        panel.reveal(vscode.ViewColumn.Beside);
        return;
      }

      panel = vscode.window.createWebviewPanel(
        'gearshift',
        'GearShift',
        vscode.ViewColumn.Beside,
        {
          enableScripts: true,
          retainContextWhenHidden: true,
          localResourceRoots: [vscode.Uri.file(path.join(context.extensionPath, 'media'))]
        }
      );

      const mediaPath = path.join(context.extensionPath, 'media');
      const styleUri = panel.webview.asWebviewUri(vscode.Uri.file(path.join(mediaPath, 'style.css')));
      const scriptUri = panel.webview.asWebviewUri(vscode.Uri.file(path.join(mediaPath, 'script.js')));

      let html = fs.readFileSync(path.join(mediaPath, 'panel.html'), 'utf8');
      const n = nonce();
      const config = vscode.workspace.getConfiguration('gearshift');
      const gears = config.get('gears');
      const soundEnabled = config.get('soundEnabled');

      html = html
        .replace(/{{cspSource}}/g, panel.webview.cspSource)
        .replace(/{{nonce}}/g, n)
        .replace('{{styleUri}}', styleUri.toString())
        .replace('{{scriptUri}}', scriptUri.toString())
        .replace('__GEARS_JSON__', JSON.stringify(gears))
        .replace('__SOUND_ENABLED__', JSON.stringify(!!soundEnabled));

      panel.webview.html = html;

      panel.webview.onDidReceiveMessage(msg => {
        if (msg.command === 'shift' && typeof msg.text === 'string') {
          sendToTerminal(msg.text);
        }
      });

      panel.onDidDispose(() => {
        panel = undefined;
      });
    })
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
