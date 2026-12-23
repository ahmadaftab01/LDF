CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  hash TEXT NOT NULL,
  avatar TEXT DEFAULT '',
  dept TEXT,
  reason TEXT,
  status TEXT DEFAULT 'pending',
  role TEXT DEFAULT 'member',
  rank TEXT DEFAULT 'Recruit',
  designation TEXT DEFAULT '',
  created TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE content (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL
);
