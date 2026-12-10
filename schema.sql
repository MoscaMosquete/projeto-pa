CREATE TABLE students (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  enrollment  TEXT NOT NULL COLLATE NOCASE UNIQUE,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE activities (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  title             TEXT NOT NULL,
  starts_at         TEXT NOT NULL,
  workload_minutes  INTEGER NOT NULL CHECK (workload_minutes > 0),
  seats             INTEGER NOT NULL CHECK (seats > 0),
  created_at        TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE registrations (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id  INTEGER NOT NULL REFERENCES students(id),
  activity_id INTEGER NOT NULL REFERENCES activities(id),
  present     INTEGER NOT NULL DEFAULT 0 CHECK (present IN (0, 1)),
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (student_id, activity_id)
);

CREATE INDEX idx_registrations_activity_id ON registrations(activity_id);
