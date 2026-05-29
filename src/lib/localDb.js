import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DB_PATH = path.join(process.cwd(), 'data', 'database.json');

// Ensure database file and directory exist
function initDb() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(
      DB_PATH,
      JSON.stringify({ users: [], months: [], expenses: [] }, null, 2),
      'utf8'
    );
  }
}

// Helper to read DB
function readDb() {
  initDb();
  try {
    const data = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading database, resetting...', err);
    return { users: [], months: [], expenses: [] };
  }
}

// Helper to write DB
function writeDb(data) {
  initDb();
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

// Simple salt/hash password helper using Node built-in crypto
function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export const LocalDB = {
  users: {
    register: (username, password) => {
      const db = readDb();
      const normalizedUsername = username.trim().toLowerCase();
      
      if (!username || !password) {
        throw new Error('Username and password are required');
      }
      
      const existing = db.users.find(u => u.username.toLowerCase() === normalizedUsername);
      if (existing) {
        throw new Error('Username already exists');
      }
      
      const newUser = {
        id: crypto.randomUUID(),
        username: username.trim(),
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString()
      };
      
      db.users.push(newUser);
      writeDb(db);
      
      // Auto-create some default months for new user convenience (e.g., current month and past month)
      const currentYearShort = new Date().getFullYear().toString().slice(-2);
      const monthsList = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
      const currentMonthIndex = new Date().getMonth();
      
      const m1Name = `${monthsList[currentMonthIndex]} ${currentYearShort}`;
      const m2Name = `${monthsList[(currentMonthIndex - 1 + 12) % 12]} ${currentYearShort}`;
      
      LocalDB.months.createMonth(newUser.id, m1Name);
      LocalDB.months.createMonth(newUser.id, m2Name);
      
      return { id: newUser.id, username: newUser.username };
    },
    
    login: (username, password) => {
      const db = readDb();
      const normalizedUsername = username.trim().toLowerCase();
      
      const user = db.users.find(u => u.username.toLowerCase() === normalizedUsername);
      if (!user) {
        throw new Error('Invalid username or password');
      }
      
      const hash = hashPassword(password);
      if (user.passwordHash !== hash) {
        throw new Error('Invalid username or password');
      }
      
      return { id: user.id, username: user.username };
    }
  },
  
  months: {
    getMonths: (userId) => {
      const db = readDb();
      // Filter months created by user
      const userMonths = db.months.filter(m => m.userId === userId);
      
      // Enhance with summary details: total spent & entry count
      return userMonths.map(m => {
        const monthExpenses = db.expenses.filter(e => e.userId === userId && e.monthId === m.id);
        const totalSpent = monthExpenses
          .filter(e => e.type !== 'In')
          .reduce((sum, e) => sum + e.amount, 0);
        return {
          ...m,
          totalSpent,
          entryCount: monthExpenses.length
        };
      });
    },
    
    createMonth: (userId, name) => {
      const db = readDb();
      const cleanedName = name.trim().toUpperCase();
      
      // Check if month already exists for this user
      const existing = db.months.find(m => m.userId === userId && m.name === cleanedName);
      if (existing) {
        return existing;
      }
      
      const newMonth = {
        id: crypto.randomUUID(),
        userId,
        name: cleanedName,
        createdAt: new Date().toISOString()
      };
      
      db.months.push(newMonth);
      writeDb(db);
      return newMonth;
    }
  },
  
  expenses: {
    getExpenses: (userId, monthId) => {
      const db = readDb();
      return db.expenses
        .filter(e => e.userId === userId && e.monthId === monthId)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()); // sort newest first
    },
    
    addExpense: (userId, monthId, { amount, category, description, date, type }) => {
      const db = readDb();
      
      // Verify month exists and belongs to user
      const month = db.months.find(m => m.id === monthId && m.userId === userId);
      if (!month) {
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
      
      db.expenses.push(newExpense);
      writeDb(db);
      return newExpense;
    },
    
    deleteExpense: (userId, expenseId) => {
      const db = readDb();
      const initialLength = db.expenses.length;
      
      db.expenses = db.expenses.filter(e => !(e.id === expenseId && e.userId === userId));
      
      if (db.expenses.length === initialLength) {
        throw new Error('Expense not found or unauthorized');
      }
      
      writeDb(db);
      return { success: true };
    }
  }
};
