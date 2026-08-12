const express = require('express');
const path = require('path');
const db = require('./db');

// Москва UTC+3
function mskNow() {
  const d = new Date();
  // Текущее UTC + 3 часа = Moscow time
  return new Date(d.getTime() + 3 * 3600000)
    .toISOString().slice(0, 19).replace('T', ' ');
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- API: applications ---

// Все заявки
app.get('/api/applications', (req, res) => {
  const rows = db.prepare(`
    SELECT a.*, c.name as category_name, c.type as category_type
    FROM applications a
    LEFT JOIN categories c ON c.id = a.category_id
    ORDER BY a.updated_at DESC
  `).all();
  res.json(rows);
});

// Создать заявку
app.post('/api/applications', (req, res) => {
  const { category_id, project_name, description, initiator, company, department, budget } = req.body;
  const now = mskNow();
  const stmt = db.prepare(`
    INSERT INTO applications (category_id, project_name, description, initiator, company, department, budget, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const info = stmt.run(category_id, project_name, description, initiator, company, department, budget || 0, now, now);
  const row = db.prepare('SELECT * FROM applications WHERE id = ?').get(info.lastInsertRowid);
  res.json(row);
});

// Обновить статус заявки
app.put('/api/applications/:id', (req, res) => {
  const { status, admin_comment, priority } = req.body;
  const now = mskNow();
  const sets = ['status = ?', 'admin_comment = ?', `updated_at = '${now}'`];
  const vals = [status, admin_comment || null];
  if (priority !== undefined && priority !== null) { sets.push('priority = ?'); vals.push(priority); }
  db.prepare(`UPDATE applications SET ${sets.join(', ')} WHERE id = ?`).run(...vals, req.params.id);
  const row = db.prepare(`
    SELECT a.*, c.name as category_name, c.type as category_type
    FROM applications a LEFT JOIN categories c ON c.id = a.category_id
    WHERE a.id = ?
  `).get(req.params.id);
  res.json(row);
});

// Категории
app.get('/api/categories', (_req, res) => {
  const rows = db.prepare('SELECT * FROM categories ORDER BY type, name').all();
  res.json(rows);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running -> http://localhost:${PORT}`));
