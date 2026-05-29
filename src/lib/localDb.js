import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Pool } from 'pg';

const IS_SERVERLESS = !!(process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NOW_BUILDER);
const DEFAULT_DB_PATH = path.join(process.cwd(), 'data', 'database.json');
const SERVERLESS_DB_PATH = '/tmp/database.json';

const DB_PATH = IS_SERVERLESS ? SERVERLESS_DB_PATH : DEFAULT_DB_PATH;

// Initialize Remote Supabase PostgreSQL Pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ...(process.env.DATABASE_URL ? {} : {
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'db.udzrohaozuodsdkbpohd.supabase.co',
    database: process.env.DB_DATABASE || 'postgres',
    password: process.env.DB_PASSWORD || 'zDy%3V@ekPbVC#*',
    port: parseInt(process.env.DB_PORT || '5432', 10),
  }),
  ssl: process.env.DB_SSL === 'false' ? false : {
    rejectUnauthorized: false
  }
});

// Ensure database file and directory exist locally for local month/expense entries
function initDb() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    try {
      fs.mkdirSync(dir, { recursive: true });
    } catch (err) {
      console.error('Failed to create DB directory:', err);
    }
  }
  if (!fs.existsSync(DB_PATH)) {
    try {
      if (IS_SERVERLESS && fs.existsSync(DEFAULT_DB_PATH)) {
        const initialData = fs.readFileSync(DEFAULT_DB_PATH, 'utf8');
        fs.writeFileSync(DB_PATH, initialData, 'utf8');
      } else {
        fs.writeFileSync(
          DB_PATH,
          JSON.stringify({ months: [], expenses: [] }, null, 2),
          'utf8'
        );
      }
    } catch (err) {
      console.error('Failed to initialize DB file:', err);
    }
  }
}

// Helper to read DB
function readDb() {
  initDb();
  try {
    const data = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(data);
    if (!parsed.months) parsed.months = [];
    if (!parsed.expenses) parsed.expenses = [];
    return parsed;
  } catch (err) {
    console.error('Error reading database, resetting...', err);
    return { months: [], expenses: [] };
  }
}

// Helper to write DB
function writeDb(data) {
  initDb();
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

// Simple salt/hash password helper
function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export const LocalDB = {
  users: {
    register: async (username, password) => {
      const normalizedUsername = username.trim().toLowerCase();
      
      if (!username || !password) {
        throw new Error('Username and password are required');
      }
      
      const existing = await pool.query('SELECT * FROM users WHERE LOWER(username) = $1', [normalizedUsername]);
      if (existing.rows.length > 0) {
        throw new Error('Username already exists');
      }
      
      const newUser = {
        id: crypto.randomUUID(),
        username: username.trim(),
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
        role: null,
        subscriptionActivatedAt: null,
        roleExpiry: null
      };
      
      await pool.query(
        'INSERT INTO users (id, username, password_hash, created_at, role, subscription_activated_at, role_expiry) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [newUser.id, newUser.username, newUser.passwordHash, newUser.createdAt, newUser.role, newUser.subscriptionActivatedAt, newUser.roleExpiry]
      );
      
      // Auto-create some default months locally for new user convenience (keeps "user entries local")
      const currentYearShort = new Date().getFullYear().toString().slice(-2);
      const monthsList = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
      const currentMonthIndex = new Date().getMonth();
      
      const m1Name = `${monthsList[currentMonthIndex]} ${currentYearShort}`;
      const m2Name = `${monthsList[(currentMonthIndex - 1 + 12) % 12]} ${currentYearShort}`;
      
      await LocalDB.months.createMonth(newUser.id, m1Name);
      await LocalDB.months.createMonth(newUser.id, m2Name);
      
      return { 
        id: newUser.id, 
        username: newUser.username,
        role: null,
        subscriptionActivatedAt: null,
        roleExpiry: null
      };
    },
    
    login: async (username, password) => {
      const normalizedUsername = username.trim().toLowerCase();
      
      const res = await pool.query('SELECT * FROM users WHERE LOWER(username) = $1', [normalizedUsername]);
      if (res.rows.length === 0) {
        throw new Error('Invalid username or password');
      }
      
      const user = res.rows[0];
      const hash = hashPassword(password);
      if (user.password_hash !== hash) {
        throw new Error('Invalid username or password');
      }
      
      // Check for Temp role expiration here and auto-remove user + their reports from remote DB if expired!
      if (user.role === 'Temp' && user.subscription_activated_at) {
        const elapsed = Date.now() - new Date(user.subscription_activated_at).getTime();
        if (elapsed > 24 * 60 * 60 * 1000) {
          // Permanently delete user + their reports from remote Postgres
          await pool.query('DELETE FROM users WHERE id = $1', [user.id]);
          await pool.query('DELETE FROM reports WHERE user_id = $1', [user.id]);
          
          // Clean up their months & expenses locally
          await pool.query('DELETE FROM months WHERE user_id = $1', [user.id]);
          
          throw new Error('Your temporary test account has expired and been deleted.');
        }
      }
      
      return { 
        id: user.id, 
        username: user.username,
        role: user.role || null,
        subscriptionActivatedAt: user.subscription_activated_at ? new Date(user.subscription_activated_at).toISOString() : null,
        roleExpiry: user.role_expiry ? new Date(user.role_expiry).toISOString() : null
      };
    },

    getById: async (userId) => {
      const res = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
      if (res.rows.length === 0) return null;
      
      const user = res.rows[0];
      
      // Auto-delete Temp users from remote Postgres if expired (24 hours)
      if (user.role === 'Temp' && user.subscription_activated_at) {
        const elapsed = Date.now() - new Date(user.subscription_activated_at).getTime();
        if (elapsed > 24 * 60 * 60 * 1000) {
          await pool.query('DELETE FROM users WHERE id = $1', [userId]);
          await pool.query('DELETE FROM reports WHERE user_id = $1', [userId]);
          
          await pool.query('DELETE FROM months WHERE user_id = $1', [userId]);
          return null;
        }
      }
      
      // Auto-expire standard roles: reset in remote Postgres
      if (user.role && user.role_expiry) {
        const elapsed = Date.now() - new Date(user.role_expiry).getTime();
        if (elapsed > 0) {
          await pool.query('UPDATE users SET role = NULL, role_expiry = NULL, subscription_activated_at = NULL WHERE id = $1', [userId]);
          user.role = null;
          user.role_expiry = null;
          user.subscription_activated_at = null;
        }
      }
      
      return {
        id: user.id,
        username: user.username,
        role: user.role || null,
        subscriptionActivatedAt: user.subscription_activated_at ? new Date(user.subscription_activated_at).toISOString() : null,
        roleExpiry: user.role_expiry ? new Date(user.role_expiry).toISOString() : null
      };
    },

    assignRole: async (userId, role) => {
      const activatedAt = new Date().toISOString();
      let expiry = null;
      
      if (role === 'FLING') {
        expiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      } else if (role === 'FWB') {
        expiry = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
      } else if (role === 'SNSP') {
        expiry = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString();
      } else if (role === 'SERIOUS') {
        expiry = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
      } else if (role === 'Temp') {
        expiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      }
      
      await pool.query(
        'UPDATE users SET role = $1, subscription_activated_at = $2, role_expiry = $3 WHERE id = $4',
        [role, activatedAt, expiry, userId]
      );
      
      const res = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
      const user = res.rows[0];
      
      return {
        id: user.id,
        username: user.username,
        role: user.role,
        subscriptionActivatedAt: user.subscription_activated_at ? new Date(user.subscription_activated_at).toISOString() : null,
        roleExpiry: user.role_expiry ? new Date(user.role_expiry).toISOString() : null
      };
    },

    getAllUsers: async () => {
      const res = await pool.query('SELECT * FROM users ORDER BY created_at DESC');
      return res.rows.map(u => ({
        id: u.id,
        username: u.username,
        role: u.role || null,
        createdAt: u.created_at ? new Date(u.created_at).toISOString() : null,
        subscriptionActivatedAt: u.subscription_activated_at ? new Date(u.subscription_activated_at).toISOString() : null,
        roleExpiry: u.role_expiry ? new Date(u.role_expiry).toISOString() : null
      }));
    },

    deleteUser: async (userId) => {
      await pool.query('DELETE FROM users WHERE id = $1', [userId]);
      await pool.query('DELETE FROM reports WHERE user_id = $1', [userId]);
      
      // Delete local month/expense files (local preservation)
      await pool.query('DELETE FROM months WHERE user_id = $1', [userId]);
      
      return { success: true };
    }
  },
  
  months: {
    getMonths: async (userId) => {
      const res = await pool.query(`
        SELECT 
          m.id,
          m.user_id as "userId",
          m.name,
          m.created_at as "createdAt",
          COALESCE(SUM(CASE WHEN e.type <> 'In' THEN e.amount ELSE 0 END), 0)::float as "totalSpent",
          COUNT(e.id)::int as "entryCount"
        FROM months m
        LEFT JOIN expenses e ON e.month_id = m.id AND e.user_id = $1
        WHERE m.user_id = $1
        GROUP BY m.id, m.user_id, m.name, m.created_at
        ORDER BY m.created_at DESC
      `, [userId]);
      return res.rows;
    },
    
    createMonth: async (userId, name) => {
      const cleanedName = name.trim().toUpperCase();
      
      // Check if month already exists for this user
      const existing = await pool.query(
        'SELECT id, user_id as "userId", name, created_at as "createdAt" FROM months WHERE user_id = $1 AND UPPER(name) = $2',
        [userId, cleanedName]
      );
      if (existing.rows.length > 0) {
        return existing.rows[0];
      }
      
      const newMonth = {
        id: crypto.randomUUID(),
        userId,
        name: cleanedName,
        createdAt: new Date().toISOString()
      };
      
      await pool.query(
        'INSERT INTO months (id, user_id, name, created_at) VALUES ($1, $2, $3, $4)',
        [newMonth.id, newMonth.userId, newMonth.name, newMonth.createdAt]
      );
      return newMonth;
    }
  },
  
  expenses: {
    getExpenses: async (userId, monthId) => {
      if (!monthId) {
        const res = await pool.query(
          'SELECT id, user_id as "userId", month_id as "monthId", amount::float, category, description, date, type, created_at as "createdAt" FROM expenses WHERE user_id = $1 ORDER BY date DESC',
          [userId]
        );
        return res.rows;
      }
      const res = await pool.query(
        'SELECT id, user_id as "userId", month_id as "monthId", amount::float, category, description, date, type, created_at as "createdAt" FROM expenses WHERE user_id = $1 AND month_id = $2 ORDER BY date DESC',
        [userId, monthId]
      );
      return res.rows;
    },
    
    addExpense: async (userId, monthId, { amount, category, description, date, type }) => {
      // Verify month exists and belongs to user
      const monthRes = await pool.query(
        'SELECT id FROM months WHERE id = $1 AND user_id = $2',
        [monthId, userId]
      );
      if (monthRes.rows.length === 0) {
        throw new Error('Month folder not found');
      }
      
      const newExpense = {
        id: crypto.randomUUID(),
        userId,
        monthId,
        amount: parseFloat(amount) || 0,
        category: category || 'Others',
        description: description || 'Unspecified Expense',
        date: date || new Date().toISOString(),
        type: type || 'Out',
        createdAt: new Date().toISOString()
      };
      
      await pool.query(
        'INSERT INTO expenses (id, user_id, month_id, amount, category, description, date, type, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
        [
          newExpense.id,
          newExpense.userId,
          newExpense.monthId,
          newExpense.amount,
          newExpense.category,
          newExpense.description,
          newExpense.date,
          newExpense.type,
          newExpense.createdAt
        ]
      );
      return newExpense;
    },
    
    deleteExpense: async (userId, expenseId) => {
      const res = await pool.query(
        'DELETE FROM expenses WHERE id = $1 AND user_id = $2',
        [expenseId, userId]
      );
      
      if (res.rowCount === 0) {
        throw new Error('Expense not found or unauthorized');
      }
      
      return { success: true };
    }
  },
  
  reports: {
    createReport: async (userId, { title, description, category }) => {
      const resUser = await pool.query('SELECT username FROM users WHERE id = $1', [userId]);
      if (resUser.rows.length === 0) throw new Error('User not found');
      const username = resUser.rows[0].username;
      
      const id = crypto.randomUUID();
      const createdAt = new Date().toISOString();
      
      await pool.query(
        'INSERT INTO reports (id, user_id, username, title, description, category, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [id, userId, username, title.trim(), description.trim(), category || 'Other', createdAt]
      );
      
      return { id, userId, username, title, description, category, createdAt };
    },
    
    getAllReports: async () => {
      const res = await pool.query('SELECT * FROM reports ORDER BY created_at DESC');
      return res.rows.map(r => ({
        id: r.id,
        userId: r.user_id,
        username: r.username,
        title: r.title,
        description: r.description,
        category: r.category,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : null
      }));
    }
  }
};
