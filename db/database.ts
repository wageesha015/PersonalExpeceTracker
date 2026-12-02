import type { SQLiteDatabase } from 'expo-sqlite';

export interface Expense {
  id: number;
  title: string;
  amount: number;
  category: string;
  date: string;
}

export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      date TEXT NOT NULL
    );
  `);
}

export async function addExpense(
  db: SQLiteDatabase,
  title: string,
  amount: number,
  category: string
): Promise<number> {
  const cleanTitle = title.trim();
  if (!cleanTitle || Number.isNaN(amount) || amount <= 0) {
    throw new Error('Invalid expense title or amount');
  }

  const date = new Date().toISOString().split('T')[0];
  const result = await db.runAsync(
    'INSERT INTO expenses (title, amount, category, date) VALUES (?, ?, ?, ?)',
    [cleanTitle, amount, category, date]
  );
  return result.lastInsertRowId;
}

export async function updateExpense(
  db: SQLiteDatabase,
  id: number,
  title: string,
  amount: number,
  category: string
): Promise<void> {
  const cleanTitle = title.trim();
  if (!cleanTitle || Number.isNaN(amount) || amount <= 0) {
    throw new Error('Invalid expense title or amount');
  }

  await db.runAsync(
    'UPDATE expenses SET title = ?, amount = ?, category = ? WHERE id = ?',
    [cleanTitle, amount, category, id]
  );
}

export async function deleteExpense(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM expenses WHERE id = ?', [id]);
}

function buildFilterClause(
  selectedFilter: string,
  searchQuery: string
): { whereSql: string; params: (string | number)[] } {
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (selectedFilter && selectedFilter !== 'All') {
    conditions.push('category = ?');
    params.push(selectedFilter);
  }

  const trimmedSearch = searchQuery.trim();
  if (trimmedSearch.length > 0) {
    conditions.push('title LIKE ?');
    params.push(`%${trimmedSearch}%`);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return { whereSql, params };
}

export async function getFilteredExpenses(
  db: SQLiteDatabase,
  selectedFilter: string,
  searchQuery: string
): Promise<Expense[]> {
  const { whereSql, params } = buildFilterClause(selectedFilter, searchQuery);
  return await db.getAllAsync<Expense>(
    `SELECT * FROM expenses ${whereSql} ORDER BY id DESC`,
    params
  );
}

export async function getFilteredTotal(
  db: SQLiteDatabase,
  selectedFilter: string,
  searchQuery: string
): Promise<number> {
  const { whereSql, params } = buildFilterClause(selectedFilter, searchQuery);
  const row = await db.getFirstAsync<{ total: number | null }>(
    `SELECT SUM(amount) AS total FROM expenses ${whereSql}`,
    params
  );
  return row?.total ?? 0;
}