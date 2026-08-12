const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'initiatives.db');
const fs = require('fs');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER NOT NULL,
    project_name TEXT NOT NULL,
    description TEXT NOT NULL,
    initiator TEXT NOT NULL,
    company TEXT NOT NULL,
    department TEXT NOT NULL,
    budget REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'new',
    priority TEXT DEFAULT NULL,
    admin_comment TEXT DEFAULT NULL,
    decision_pe_stle TEXT DEFAULT NULL,
    decision_core_process TEXT DEFAULT NULL,
    decision_support_process TEXT DEFAULT NULL,
    decision_result TEXT DEFAULT NULL,
    decision_cost TEXT DEFAULT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id)
  );
`);

// Seed default categories — remove duplicates, insert missing
const cats = [
  ['Производство', 'project_type'],
  ['Развитие инфраструктуры', 'project_type'],
  ['Цифровая трансформация', 'project_type'],
  ['Безопасность', 'project_type'],
  ['Экология', 'project_type'],
  ['HR и обучение', 'project_type'],
];
// Remove duplicates — keep the row with lowest id for each (name,type) pair
db.prepare(`DELETE FROM categories WHERE rowid NOT IN (
  SELECT MIN(rowid) FROM categories GROUP BY name, type
)`).run();
const getCat = db.prepare('SELECT id FROM categories WHERE name = ? AND type = ?');
const insertCat = db.prepare('INSERT INTO categories (name, type) VALUES (?, ?)');
cats.forEach(([name, type]) => {
  if (!getCat.get(name, type)) insertCat.run(name, type);
});

module.exports = db;
