# CCM — Claude Conversation Manager

A local web app for browsing, searching, editing, compressing, combining, and exporting Claude Code conversation history. CCM reads the JSONL files stored in `~/.claude/projects/` and provides a rich UI for managing them.

## This is a complete experiment to see what claude code team agents could do from one prompt. 

#### Warning: WIP, The Tools/Seach are sort of useful as well as seeing how Claude works thought problems.

## Prerequisites

- **Node.js** 20+ (for native `better-sqlite3` support)
- **npm** 9+
- **Claude Code** conversation history in `~/.claude/projects/`

## Quick Start

```bash
# Install dependencies
npm install

# Start the dev server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser. On first launch the database will be empty — click the **Reindex** button in the top bar to scan your Claude projects directory and populate the index.

## Features

### Browse & Search
- **Conversation list** — sortable by date, project, message count, tokens, or model. Filter by project from the sidebar.
- **Full-text search** — FTS5-powered search across all conversation content. Accessible via the Search page or `Cmd+K`.
- **Conversation detail** — view messages with syntax-highlighted code blocks, collapsible tool calls, and thinking blocks. Large conversations are paginated (50 messages at a time).

### Organize
- **Tags** — create colored tags and apply them to conversations. Bulk-tag multiple sessions at once.
- **Stars & labels** — star important conversations and add custom labels/notes.
- **Delete** — soft-delete hides conversations from the UI. Hard-delete removes the JSONL file (with confirmation).

### Combine & Compress
- **Combine wizard** — merge multiple conversations into one. Select sessions, preview an interleaved timeline, reorder messages, and save.
- **Manual compression** — remove messages, strip tool output, edit text inline, and add summary notes. See live token counts as you compress.
- **AI compression** — (requires Anthropic API key in Settings) light, medium, and heavy compression levels.

### Export
Four export formats, accessible from any conversation detail page:

| Format | Description |
|--------|-------------|
| **Compact Summary** (MD) | Structured markdown with decisions, code changes, commands, and key context |
| **Condensed JSONL** | Stripped-down JSONL with only user and assistant text (no tool calls) |
| **Memory File** (MD) | Compatible with `~/.claude/projects/{project}/memory/` for feeding context back into Claude |
| **Clipboard Context** | Plain text optimized for pasting into a new Claude session |

### Backup & Restore
- Create full backups of all indexed JSONL files to `ccm-data/backups/`
- Restore individual backups
- Revision history tracks every modify operation (compress, combine, edit, delete)

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd+K` | Focus search / go to search page |
| `j` / `k` | Navigate up/down in conversation list |
| `Enter` | Open selected conversation |
| `Escape` | Go back |
| `Cmd+Shift+D` | Toggle dark mode |

## Project Structure

```
src/
  lib/
    components/         # Svelte 5 UI components
      conversations/    # MessageBubble, ToolCallBlock, ThinkingBlock, CodeBlock
      export/           # ExportDialog
      layout/           # Sidebar, TopBar
      tags/             # TagBadge, TagSelector, TagCloud, TagManager
    server/
      db/               # SQLite (better-sqlite3) with WAL mode
        migrations/     # Versioned SQL migrations
        queries/        # Typed query functions per table
      indexer/          # JSONL scanner, sessions-index.json reader, FTS builder
      parser/           # Streaming JSONL reader, event parser, session assembler
      services/         # Business logic (backup, export, conversation, settings)
    types/              # Shared TypeScript interfaces
    utils/              # Path decoding, time formatting, token estimation
  routes/
    api/                # REST endpoints for indexing, search, tags, export, etc.
    backups/            # Backup management page
    combine/            # Multi-session combine wizard
    conversations/[id]/ # Conversation detail + compression page
    search/             # Full-text search page
    settings/           # App settings page
ccm-data/               # Local data (git-ignored)
  backups/              # Backup snapshots
  combined/             # Combined conversation files
  compressed/           # Compressed conversation files
  exports/              # Exported files
  ccm.db                # SQLite database
```

## Configuration

Visit **Settings** (gear icon in the top bar) to configure:

- **Source directories** — where to scan for Claude projects (default: `~/.claude/projects`)
- **Anthropic API key** — required for AI-powered compression
- **Auto-index interval** — how often to check for new conversations (seconds)
- **Dark mode** — on by default

## Scripts

```bash
npm run dev        # Start dev server with hot reload
npm run build      # Production build
npm run preview    # Preview production build locally
npm run check      # TypeScript type checking
npm run test       # Run tests (vitest)
```

## Tech Stack

- **SvelteKit** with Svelte 5 (runes)
- **Tailwind CSS v4**
- **better-sqlite3** — SQLite with WAL mode, FTS5 full-text search
- **highlight.js** — syntax highlighting in code blocks
- **adapter-node** — runs as a Node.js server

## How Indexing Works

1. CCM scans each subdirectory in `~/.claude/projects/`
2. If a `sessions-index.json` exists (written by Claude Code), it reads pre-computed metadata — this is the fast path that avoids parsing JSONL
3. For FTS, each JSONL file is streamed line-by-line, parsed into events, and text content is extracted and inserted into the FTS5 index in batches of 100
4. Incremental indexing only processes files with a newer modification time than the last index run

## Data Safety

- CCM is **read-only by default** — it never modifies your original JSONL files unless you explicitly hard-delete or restore a backup
- Soft-delete only sets a flag in the SQLite database
- All data (DB, backups, exports) is stored in `ccm-data/` which is git-ignored
