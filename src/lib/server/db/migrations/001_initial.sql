-- Sessions table
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,                -- session UUID
  project_path TEXT NOT NULL,         -- decoded project path
  project_dir TEXT NOT NULL,          -- raw directory name (e.g. -Users-john-Sites-project)
  file_path TEXT NOT NULL,            -- full path to JSONL file
  file_mtime INTEGER,                -- file modification time
  summary TEXT,                       -- session summary
  first_prompt TEXT,                  -- first user prompt
  message_count INTEGER DEFAULT 0,
  total_tokens INTEGER DEFAULT 0,
  input_tokens INTEGER DEFAULT 0,
  output_tokens INTEGER DEFAULT 0,
  model TEXT,                         -- primary model used
  git_branch TEXT,
  created_at TEXT NOT NULL,           -- ISO timestamp
  modified_at TEXT NOT NULL,          -- ISO timestamp
  duration_seconds INTEGER DEFAULT 0,
  is_sidechain INTEGER DEFAULT 0,
  is_deleted INTEGER DEFAULT 0,
  is_starred INTEGER DEFAULT 0,
  label TEXT,                         -- user label
  notes TEXT,                         -- user notes
  indexed_at TEXT                     -- when last indexed
);

-- Full-text search
CREATE VIRTUAL TABLE IF NOT EXISTS sessions_fts USING fts5(
  session_id,
  content,
  tokenize='porter unicode61'
);

-- Tags
CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  color TEXT DEFAULT '#6366f1',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS session_tags (
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (session_id, tag_id)
);

-- Combinations
CREATE TABLE IF NOT EXISTS combinations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  source_session_ids TEXT NOT NULL,    -- JSON array of session IDs
  output_path TEXT NOT NULL,           -- path to combined file
  created_at TEXT DEFAULT (datetime('now')),
  total_tokens INTEGER DEFAULT 0
);

-- Compressions
CREATE TABLE IF NOT EXISTS compressions (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id),
  compression_type TEXT NOT NULL,      -- 'manual', 'ai_light', 'ai_medium', 'ai_heavy'
  original_tokens INTEGER DEFAULT 0,
  compressed_tokens INTEGER DEFAULT 0,
  compression_ratio REAL DEFAULT 0,
  output_path TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Revisions (for undo history)
CREATE TABLE IF NOT EXISTS revisions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL REFERENCES sessions(id),
  operation TEXT NOT NULL,             -- 'compress', 'combine', 'edit', 'delete', 'tag'
  before_snapshot TEXT,                -- JSON snapshot of previous state
  after_snapshot TEXT,                 -- JSON snapshot of new state
  created_at TEXT DEFAULT (datetime('now'))
);

-- Backups
CREATE TABLE IF NOT EXISTS backups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  session_count INTEGER DEFAULT 0,
  total_size INTEGER DEFAULT 0,
  backup_path TEXT NOT NULL,
  manifest TEXT,                       -- JSON manifest
  created_at TEXT DEFAULT (datetime('now'))
);

-- Settings
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Migration tracking
CREATE TABLE IF NOT EXISTS _migrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  applied_at TEXT DEFAULT (datetime('now'))
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_sessions_project ON sessions(project_path);
CREATE INDEX IF NOT EXISTS idx_sessions_created ON sessions(created_at);
CREATE INDEX IF NOT EXISTS idx_sessions_deleted ON sessions(is_deleted);
CREATE INDEX IF NOT EXISTS idx_sessions_starred ON sessions(is_starred);
CREATE INDEX IF NOT EXISTS idx_compressions_session ON compressions(session_id);
CREATE INDEX IF NOT EXISTS idx_revisions_session ON revisions(session_id);
