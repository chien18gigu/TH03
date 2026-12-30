import { Platform } from 'react-native';

let SQLite = null;
try {
  if (Platform.OS !== 'web') {
    // eslint-disable-next-line global-require
    SQLite = require('expo-sqlite');
  }
} catch (err) {
  console.warn('expo-sqlite unavailable, using memory fallback:', err);
  SQLite = null;
}

const DB_NAME = 'th03_tasks.db';
let dbInstance = null;
let fallbackTasks = [];

function hasNativeSQLite() {
  return Boolean(SQLite && typeof SQLite.openDatabaseSync === 'function');
}

function getDb() {
  if (!hasNativeSQLite()) return null;
  if (!dbInstance) {
    dbInstance = SQLite.openDatabaseSync(DB_NAME);
  }
  return dbInstance;
}

export function initTasksDb() {
  const db = getDb();
  if (!db) {
    return { mode: 'memory-fallback', warning: 'Thiếu native SQLite (đang dùng bộ nhớ tạm).' };
  }

  db.execSync(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL UNIQUE COLLATE NOCASE,
      description TEXT NOT NULL DEFAULT '',
      priority TEXT NOT NULL DEFAULT 'Trung bình',
      done INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_tasks_done ON tasks(done);
  `);

  return { mode: 'sqlite', warning: '' };
}

export function seedTasksIfEmpty() {
  const current = getTasks({ search: '', status: 'ALL' });
  if (current.length > 0) return;

  const samples = [
    ['Thiết kế bảng SQLite', 'Tạo bảng tasks với ràng buộc UNIQUE cho title.', 'Cao', 1],
    ['Viết truy vấn tham số', 'Dùng ? cho INSERT, UPDATE, DELETE và LIKE.', 'Cao', 0],
    ['Kiểm thử mở lại app', 'Tắt Expo Go và mở lại để xác nhận dữ liệu còn.', 'Trung bình', 0],
  ];

  for (const [title, description, priority, done] of samples) {
    try {
      addTask({ title, description, priority, done: Boolean(done) });
    } catch (_) {
      // Bỏ qua nếu đã tồn tại
    }
  }
}

export function getTasks({ search = '', status = 'ALL' } = {}) {
  const q = String(search || '').trim().toLowerCase();
  const db = getDb();

  if (!db) {
    return fallbackTasks
      .filter((t) => {
        const matchStatus =
          status === 'ALL' ||
          (status === 'DONE' && t.done === 1) ||
          (status === 'TODO' && t.done === 0);
        const matchQuery =
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q);
        return matchStatus && matchQuery;
      })
      .sort((a, b) => b.id - a.id);
  }

  const conditions = [];
  const params = [];

  if (status === 'DONE') {
    conditions.push('done = 1');
  } else if (status === 'TODO') {
    conditions.push('done = 0');
  }

  if (q) {
    conditions.push('(LOWER(title) LIKE ? OR LOWER(description) LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return db.getAllSync(
    `SELECT id, title, description, priority, done, updated_at FROM tasks ${where} ORDER BY id DESC;`,
    params
  );
}

function isDuplicateTitle(title, excludeId = null) {
  const normalized = String(title || '').trim().toLowerCase();
  const db = getDb();

  if (!db) {
    return fallbackTasks.some(
      (t) => t.title.toLowerCase() === normalized && t.id !== excludeId
    );
  }

  const row = excludeId
    ? db.getFirstSync('SELECT id FROM tasks WHERE LOWER(title) = ? AND id != ?;', [
        normalized,
        Number(excludeId),
      ])
    : db.getFirstSync('SELECT id FROM tasks WHERE LOWER(title) = ?;', [normalized]);

  return Boolean(row);
}

export function addTask({ title, description = '', priority = 'Trung bình', done = false }) {
  const cleanTitle = String(title || '').trim();
  const cleanDesc = String(description || '').trim();
  if (!cleanTitle) throw new Error('Tên công việc không được để trống.');

  if (isDuplicateTitle(cleanTitle)) {
    throw new Error(`Công việc "${cleanTitle}" đã tồn tại (trùng lặp).`);
  }

  const now = new Date().toLocaleString('vi-VN');
  const doneInt = done ? 1 : 0;
  const db = getDb();

  if (!db) {
    const item = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      title: cleanTitle,
      description: cleanDesc,
      priority,
      done: doneInt,
      updated_at: now,
    };
    fallbackTasks = [item, ...fallbackTasks];
    return item.id;
  }

  try {
    const res = db.runSync(
      'INSERT INTO tasks (title, description, priority, done, updated_at) VALUES (?, ?, ?, ?, ?);',
      [cleanTitle, cleanDesc, priority, doneInt, now]
    );
    return res.lastInsertRowId;
  } catch (err) {
    if (String(err?.message || '').toUpperCase().includes('UNIQUE')) {
      throw new Error(`Công việc "${cleanTitle}" đã tồn tại (UNIQUE constraint).`);
    }
    throw err;
  }
}

export function updateTask(id, { title, description = '', priority = 'Trung bình', done = false }) {
  const cleanTitle = String(title || '').trim();
  const cleanDesc = String(description || '').trim();
  if (!cleanTitle) throw new Error('Tên công việc không được để trống.');

  if (isDuplicateTitle(cleanTitle, id)) {
    throw new Error(`Công việc "${cleanTitle}" đã tồn tại ở bản ghi khác.`);
  }

  const now = new Date().toLocaleString('vi-VN');
  const doneInt = done ? 1 : 0;
  const db = getDb();

  if (!db) {
    fallbackTasks = fallbackTasks.map((t) =>
      t.id === id
        ? { ...t, title: cleanTitle, description: cleanDesc, priority, done: doneInt, updated_at: now }
        : t
    );
    return;
  }

  db.runSync(
    'UPDATE tasks SET title = ?, description = ?, priority = ?, done = ?, updated_at = ? WHERE id = ?;',
    [cleanTitle, cleanDesc, priority, doneInt, now, Number(id)]
  );
}

export function toggleTaskDone(id, currentDone) {
  const nextDone = currentDone ? 0 : 1;
  const now = new Date().toLocaleString('vi-VN');
  const db = getDb();

  if (!db) {
    fallbackTasks = fallbackTasks.map((t) =>
      t.id === id ? { ...t, done: nextDone, updated_at: now } : t
    );
    return;
  }

  db.runSync('UPDATE tasks SET done = ?, updated_at = ? WHERE id = ?;', [
    nextDone,
    now,
    Number(id),
  ]);
}

export function deleteTask(id) {
  const db = getDb();
  if (!db) {
    fallbackTasks = fallbackTasks.filter((t) => t.id !== id);
    return;
  }

  db.runSync('DELETE FROM tasks WHERE id = ?;', [Number(id)]);
}

export function getTableInfo() {
  const db = getDb();
  if (!db) return [];
  return db.getAllSync('PRAGMA table_info(tasks);');
}