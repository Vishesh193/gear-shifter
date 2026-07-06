# GearShift — Claude Model Switcher for VS Code

A stick-shift panel for switching Claude Code models mid-session, styled after
the ModelShift gauge-and-gearbox look. Tap a gear, it plays a synthesized
mechanical clunk, and types the matching `/model ...` command into your
active terminal — same idea as the Mac app, but as a VS Code side panel that
works on any OS/IDE that runs VS Code (Windows, Linux, macOS, Cursor,
VS Code Insiders, etc.).

No audio files are bundled — the "gear clunk" is generated live with the
Web Audio API (noise burst + pitch-drop thunk + click), so there's nothing
to download or worry about licensing.

## Install (2 minutes, no publishing needed)

**Option A — try it instantly (Extension Development Host)**
1. Open this `gearshift` folder in VS Code: `code /path/to/gearshift`
2. Press `F5` (or Run → Start Debugging). A second "Extension Development Host"
   window opens with GearShift active.
3. In that window, run the command **GearShift: Open Panel** from the
   Command Palette (`Ctrl/Cmd+Shift+P`), or press `Ctrl+Alt+G` / `Cmd+Alt+G`.

**Option B — install permanently**
1. Install the packager once: `npm install -g @vscode/vsce`
2. From inside the `gearshift` folder: `vsce package`
   This produces `gearshift-0.1.0.vsix`.
3. In VS Code: Extensions view → `...` menu → **Install from VSIX...** →
   select that file. It now behaves like any other installed extension and
   survives restarts.

Both options work identically in Cursor and other VS Code forks — just point
their Command Palette at the same install steps.

## How to use it

1. Open the integrated terminal and start your Claude Code session as usual.
2. Open the GearShift panel (`Ctrl+Alt+G` / `Cmd+Alt+G`).
3. Tap a gear. GearShift finds your active terminal, types the mapped
   `/model ...` command, and (by default) presses Enter for you.

If you run multiple terminals, set `gearshift.terminalName` in your settings
so GearShift always targets the right one instead of "whichever terminal is
currently focused."

## Customizing the gears

Everything is driven by settings — open `settings.json`
(`Ctrl/Cmd+Shift+P` → "Preferences: Open User Settings (JSON)") and add:

```jsonc
"gearshift.gears": [
  { "id": "1", "label": "HAIKU",     "command": "/model claude-haiku-4-5-20251001" },
  { "id": "2", "label": "SONNET",    "command": "/model claude-sonnet-5" },
  { "id": "3", "label": "SONNET 1M", "command": "/model claude-sonnet-5[1m]" },
  { "id": "4", "label": "OPUS",      "command": "/model claude-opus-4-8" },
  { "id": "5", "label": "FABLE",     "command": "/model claude-fable-5" },
  { "id": "R", "label": "DEFAULT",   "command": "/model default" }
],
"gearshift.terminalName": "Claude Code",
"gearshift.pressEnter": true,
"gearshift.soundEnabled": true
```

Notes:
- **Verify the exact `/model` aliases against your installed Claude Code CLI
  version** — the defaults above are a reasonable starting point, not a
  guarantee. Run `/model` with no argument in a Claude Code session to see
  what it currently accepts, and edit the list to match.
- You can have any number of gears; they'll fill the top row first, then the
  bottom row, alternating (gear 1 → top, gear 2 → bottom, gear 3 → top, ...),
  matching the H-pattern layout.
- Set `gearshift.pressEnter` to `false` if you'd rather have the command
  typed but not submitted, so you can glance at it before hitting Enter
  yourself.

## Project layout

```
gearshift/
├── package.json      extension manifest, commands, settings schema
├── extension.js      activation, webview creation, terminal.sendText()
├── media/
│   ├── panel.html     panel markup
│   ├── style.css      dark gauge/gearbox theme
│   └── script.js      gear rendering, needle animation, clunk sound, messaging
└── README.md
```

No build step, no external dependencies — it's plain JS so `F5` just works.
