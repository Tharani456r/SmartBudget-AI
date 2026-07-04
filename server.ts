/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// Path for JSON Database
const DB_PATH = path.join(process.cwd(), 'db.json');

// Helper to initialize and read/write DB
interface DBUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

interface DBData {
  users: DBUser[];
  income: any[];
  expenses: any[];
  budgets: any[];
  notifications: any[];
  goals: any[];
}

const DEFAULT_DB: DBData = {
  users: [
    {
      id: 'demo-user',
      name: 'Demo User',
      email: 'demo@example.com',
      passwordHash: 'password123', // Simple text check for demonstration/sandbox ease
      createdAt: new Date('2026-01-01T12:00:00Z').toISOString(),
    }
  ],
  income: [
    { id: 'inc-1', userId: 'demo-user', amount: 5000, category: 'Salary', description: 'Monthly primary job salary', date: '2026-06-01' },
    { id: 'inc-2', userId: 'demo-user', amount: 1200, category: 'Business', description: 'Consulting freelance project', date: '2026-06-15' },
    { id: 'inc-3', userId: 'demo-user', amount: 350, category: 'Other', description: 'Sold old graphics card', date: '2026-06-22' },
    { id: 'inc-4', userId: 'demo-user', amount: 5000, category: 'Salary', description: 'Monthly primary job salary', date: '2026-05-01' },
    { id: 'inc-5', userId: 'demo-user', amount: 800, category: 'Business', description: 'Web development gig', date: '2026-05-18' },
  ],
  expenses: [
    // June 2026
    { id: 'exp-1', userId: 'demo-user', amount: 1500, category: 'Rent', description: 'Downtown apartment rent', date: '2026-06-01' },
    { id: 'exp-2', userId: 'demo-user', amount: 180, category: 'Food', description: 'Weekly groceries', date: '2026-06-03' },
    { id: 'exp-3', userId: 'demo-user', amount: 120, category: 'Food', description: 'Fine dining weekend', date: '2026-06-07' },
    { id: 'exp-4', userId: 'demo-user', amount: 150, category: 'Food', description: 'Weekly groceries run', date: '2026-06-15' },
    { id: 'exp-5', userId: 'demo-user', amount: 200, category: 'Travel', description: 'Fuel and public transport pass', date: '2026-06-05' },
    { id: 'exp-6', userId: 'demo-user', amount: 450, category: 'Shopping', description: 'Mechanical keyboard purchase', date: '2026-06-12' },
    { id: 'exp-7', userId: 'demo-user', amount: 200, category: 'Shopping', description: 'Summer clothes collection', date: '2026-06-18' },
    { id: 'exp-8', userId: 'demo-user', amount: 350, category: 'Bills', description: 'Electricity, water, high-speed fiber internet', date: '2026-06-03' },
    { id: 'exp-9', userId: 'demo-user', amount: 150, category: 'Education', description: 'AI courses & technical books', date: '2026-06-10' },
    { id: 'exp-10', userId: 'demo-user', amount: 80, category: 'Medical', description: 'Dental general checkup & prescription', date: '2026-06-18' },
    { id: 'exp-11', userId: 'demo-user', amount: 110, category: 'Other', description: 'Gifts for family', date: '2026-06-25' },
    // May 2026
    { id: 'exp-12', userId: 'demo-user', amount: 1500, category: 'Rent', description: 'Downtown apartment rent', date: '2026-05-01' },
    { id: 'exp-13', userId: 'demo-user', amount: 400, category: 'Food', description: 'Groceries and dining May', date: '2026-05-10' },
    { id: 'exp-14', userId: 'demo-user', amount: 250, category: 'Travel', description: 'May train and car fuel', date: '2026-05-08' },
    { id: 'exp-15', userId: 'demo-user', amount: 300, category: 'Shopping', description: 'Random shopping', date: '2026-05-20' },
    { id: 'exp-16', userId: 'demo-user', amount: 320, category: 'Bills', description: 'May utilities & internet', date: '2026-05-04' },
    { id: 'exp-17', userId: 'demo-user', amount: 50, category: 'Medical', description: 'Flu medicine', date: '2026-05-15' },
  ],
  budgets: [
    { id: 'b-1', userId: 'demo-user', category: 'Food', limitAmount: 400 },
    { id: 'b-2', userId: 'demo-user', category: 'Rent', limitAmount: 1500 },
    { id: 'b-3', userId: 'demo-user', category: 'Travel', limitAmount: 250 },
    { id: 'b-4', userId: 'demo-user', category: 'Shopping', limitAmount: 500 },
    { id: 'b-5', userId: 'demo-user', category: 'Bills', limitAmount: 400 },
    { id: 'b-6', userId: 'demo-user', category: 'Education', limitAmount: 200 },
    { id: 'b-7', userId: 'demo-user', category: 'Medical', limitAmount: 150 },
    { id: 'b-8', userId: 'demo-user', category: 'Other', limitAmount: 200 }
  ],
  notifications: [
    {
      id: 'notif-1',
      userId: 'demo-user',
      title: 'Budget Exceeded Warning',
      message: 'You have exceeded your "Food" budget category limit of $400. Current spend: $450.',
      type: 'warning',
      date: '2026-06-25T14:30:00Z',
      read: false
    },
    {
      id: 'notif-2',
      userId: 'demo-user',
      title: 'Budget Exceeded Warning',
      message: 'You have exceeded your "Shopping" budget category limit of $500. Current spend: $650.',
      type: 'warning',
      date: '2026-06-18T18:15:00Z',
      read: false
    },
    {
      id: 'notif-3',
      userId: 'demo-user',
      title: 'Monthly Savings Summary',
      message: 'Fantastic work! In June, you saved $3,120.00, which is a whopping 47.6% savings rate of your total $6,550.00 income.',
      type: 'success',
      date: '2026-06-30T23:59:00Z',
      read: true
    }
  ],
  goals: [
    {
      id: 'goal-demo-1',
      userId: 'demo-user',
      name: 'Emergency Fund',
      targetAmount: 5000,
      currentAmount: 3200,
      targetDate: '2026-12-31',
      category: 'Savings',
      createdAt: new Date('2026-01-01T12:00:00Z').toISOString(),
    },
    {
      id: 'goal-demo-2',
      userId: 'demo-user',
      name: 'New MacBook Pro',
      targetAmount: 2000,
      currentAmount: 2000,
      targetDate: '2026-07-01',
      category: 'Gadgets',
      createdAt: new Date('2026-03-01T12:00:00Z').toISOString(),
    }
  ]
};

function readDB(): DBData {
  try {
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf-8');
      return DEFAULT_DB;
    }
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const db = JSON.parse(raw);
    if (!db.goals) {
      db.goals = [];
    }
    return db;
  } catch (error) {
    console.error('Error reading DB:', error);
    return DEFAULT_DB;
  }
}

function writeDB(data: DBData) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error writing DB:', error);
  }
}

// Ensure database is initialized
readDB();

// Authentication middleware
function authenticate(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing or invalid token' });
    return;
  }
  const userId = authHeader.split(' ')[1];
  const db = readDB();
  const user = db.users.find(u => u.id === userId);
  if (!user) {
    res.status(401).json({ error: 'Unauthorized: User not found' });
    return;
  }
  (req as any).user = user;
  next();
}

// --- API ROUTES ---

// 1. Authentication
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    res.status(400).json({ error: 'All fields (name, email, password) are required.' });
    return;
  }

  const db = readDB();
  const existing = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    res.status(400).json({ error: 'A user with this email already exists.' });
    return;
  }

  const newUser: DBUser = {
    id: `u-${Date.now()}`,
    name,
    email: email.toLowerCase(),
    passwordHash: password, // Simple plain text match for prototype/demo safety
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  
  // Seed default budgets for a new user
  const defaultCategories = ['Food', 'Rent', 'Travel', 'Shopping', 'Bills', 'Education', 'Medical', 'Other'];
  defaultCategories.forEach((cat, index) => {
    db.budgets.push({
      id: `b-${newUser.id}-${index}`,
      userId: newUser.id,
      category: cat,
      limitAmount: cat === 'Rent' ? 1000 : cat === 'Food' ? 300 : 200
    });
  });

  // Welcome notification
  db.notifications.push({
    id: `notif-${Date.now()}`,
    userId: newUser.id,
    title: 'Welcome to Budget Planning Agent!',
    message: 'We have pre-configured some basic spending budgets for you. Go to the Budgets panel to customize them!',
    type: 'success',
    date: new Date().toISOString(),
    read: false
  });

  writeDB(db);

  res.status(201).json({
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    token: newUser.id
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const db = readDB();
  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user || user.passwordHash !== password) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    token: user.id
  });
});

app.get('/api/auth/me', authenticate, (req, res) => {
  const user = (req as any).user;
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
  });
});

// 2. Income
app.get('/api/income', authenticate, (req, res) => {
  const user = (req as any).user;
  const db = readDB();
  const userIncome = db.income.filter(inc => inc.userId === user.id);
  res.json(userIncome);
});

app.post('/api/income', authenticate, (req, res) => {
  const user = (req as any).user;
  const { amount, category, description, date } = req.body;
  if (!amount || isNaN(Number(amount)) || Number(amount) <= 0 || !category || !date) {
    res.status(400).json({ error: 'Valid amount, category, and date are required.' });
    return;
  }

  const db = readDB();
  const newIncome = {
    id: `inc-${Date.now()}`,
    userId: user.id,
    amount: Number(amount),
    category,
    description: description || '',
    date
  };

  db.income.push(newIncome);
  writeDB(db);

  res.status(201).json(newIncome);
});

app.delete('/api/income/:id', authenticate, (req, res) => {
  const user = (req as any).user;
  const { id } = req.params;
  const db = readDB();
  const index = db.income.findIndex(inc => inc.id === id && inc.userId === user.id);
  
  if (index === -1) {
    res.status(404).json({ error: 'Income entry not found.' });
    return;
  }

  db.income.splice(index, 1);
  writeDB(db);
  res.json({ success: true });
});

// 3. Expenses
app.get('/api/expenses', authenticate, (req, res) => {
  const user = (req as any).user;
  const db = readDB();
  const userExpenses = db.expenses.filter(exp => exp.userId === user.id);
  res.json(userExpenses);
});

app.post('/api/expenses', authenticate, (req, res) => {
  const user = (req as any).user;
  const { amount, category, description, date } = req.body;
  if (!amount || isNaN(Number(amount)) || Number(amount) <= 0 || !category || !date) {
    res.status(400).json({ error: 'Valid amount, category, and date are required.' });
    return;
  }

  const db = readDB();
  const newExpense = {
    id: `exp-${Date.now()}`,
    userId: user.id,
    amount: Number(amount),
    category,
    description: description || '',
    date
  };

  db.expenses.push(newExpense);

  // Check budget violation
  const budgets = db.budgets.filter(b => b.userId === user.id);
  const targetBudget = budgets.find(b => b.category === category);
  
  if (targetBudget) {
    // Calculate total spent in this month (from the current date)
    const currentMonth = date.substring(0, 7); // e.g. "2026-06"
    const sameMonthExpenses = db.expenses.filter(e => e.userId === user.id && e.category === category && e.date.startsWith(currentMonth));
    const totalSpent = sameMonthExpenses.reduce((sum, e) => sum + e.amount, 0);

    if (totalSpent > targetBudget.limitAmount) {
      // Create budget alert notification
      db.notifications.push({
        id: `notif-${Date.now()}`,
        userId: user.id,
        title: 'Budget Exceeded Warning',
        message: `You have exceeded your "${category}" budget category limit of $${targetBudget.limitAmount}. Current monthly spend: $${totalSpent}.`,
        type: 'warning',
        date: new Date().toISOString(),
        read: false
      });
    }
  }

  writeDB(db);
  res.status(201).json(newExpense);
});

app.delete('/api/expenses/:id', authenticate, (req, res) => {
  const user = (req as any).user;
  const { id } = req.params;
  const db = readDB();
  const index = db.expenses.findIndex(exp => exp.id === id && exp.userId === user.id);
  
  if (index === -1) {
    res.status(404).json({ error: 'Expense entry not found.' });
    return;
  }

  db.expenses.splice(index, 1);
  writeDB(db);
  res.json({ success: true });
});

// 4. Budgets
app.get('/api/budgets', authenticate, (req, res) => {
  const user = (req as any).user;
  const db = readDB();
  const userBudgets = db.budgets.filter(b => b.userId === user.id);
  res.json(userBudgets);
});

app.post('/api/budgets', authenticate, (req, res) => {
  const user = (req as any).user;
  const { category, limitAmount } = req.body;
  if (!category || isNaN(Number(limitAmount)) || Number(limitAmount) < 0) {
    res.status(400).json({ error: 'Valid category and limit amount are required.' });
    return;
  }

  const db = readDB();
  const existingIndex = db.budgets.findIndex(b => b.userId === user.id && b.category === category);
  
  if (existingIndex !== -1) {
    db.budgets[existingIndex].limitAmount = Number(limitAmount);
    writeDB(db);
    res.json(db.budgets[existingIndex]);
  } else {
    const newBudget = {
      id: `b-${Date.now()}`,
      userId: user.id,
      category,
      limitAmount: Number(limitAmount)
    };
    db.budgets.push(newBudget);
    writeDB(db);
    res.status(201).json(newBudget);
  }
});

// 5. Notifications
app.get('/api/notifications', authenticate, (req, res) => {
  const user = (req as any).user;
  const db = readDB();
  const userNotifs = db.notifications
    .filter(n => n.userId === user.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  res.json(userNotifs);
});

app.post('/api/notifications/:id/read', authenticate, (req, res) => {
  const user = (req as any).user;
  const { id } = req.params;
  const db = readDB();
  const notif = db.notifications.find(n => n.id === id && n.userId === user.id);
  
  if (notif) {
    notif.read = true;
    writeDB(db);
    res.json(notif);
  } else {
    res.status(404).json({ error: 'Notification not found' });
  }
});

// Clear all notifications
app.post('/api/notifications/clear', authenticate, (req, res) => {
  const user = (req as any).user;
  const db = readDB();
  db.notifications = db.notifications.filter(n => n.userId !== user.id);
  writeDB(db);
  res.json({ success: true });
});

// 5.5 Transaction Editing & Savings Goals
app.put('/api/income/:id', authenticate, (req, res) => {
  const user = (req as any).user;
  const { id } = req.params;
  const { amount, category, description, date } = req.body;
  if (!amount || isNaN(Number(amount)) || Number(amount) <= 0 || !category || !date) {
    res.status(400).json({ error: 'Valid amount, category, and date are required.' });
    return;
  }
  const db = readDB();
  const index = db.income.findIndex(inc => inc.id === id && inc.userId === user.id);
  if (index === -1) {
    res.status(404).json({ error: 'Income entry not found.' });
    return;
  }
  db.income[index] = {
    ...db.income[index],
    amount: Number(amount),
    category,
    description: description || '',
    date
  };
  writeDB(db);
  res.json(db.income[index]);
});

app.put('/api/expenses/:id', authenticate, (req, res) => {
  const user = (req as any).user;
  const { id } = req.params;
  const { amount, category, description, date } = req.body;
  if (!amount || isNaN(Number(amount)) || Number(amount) <= 0 || !category || !date) {
    res.status(400).json({ error: 'Valid amount, category, and date are required.' });
    return;
  }
  const db = readDB();
  const index = db.expenses.findIndex(exp => exp.id === id && exp.userId === user.id);
  if (index === -1) {
    res.status(404).json({ error: 'Expense entry not found.' });
    return;
  }
  db.expenses[index] = {
    ...db.expenses[index],
    amount: Number(amount),
    category,
    description: description || '',
    date
  };

  // Check budget alert
  const budgets = db.budgets.filter(b => b.userId === user.id);
  const targetBudget = budgets.find(b => b.category === category);
  if (targetBudget) {
    const currentMonth = date.substring(0, 7);
    const sameMonthExpenses = db.expenses.filter(e => e.userId === user.id && e.category === category && e.date.startsWith(currentMonth));
    const totalSpent = sameMonthExpenses.reduce((sum, e) => sum + e.amount, 0);

    if (totalSpent > targetBudget.limitAmount) {
      db.notifications.push({
        id: `notif-${Date.now()}`,
        userId: user.id,
        title: 'Budget Exceeded Warning ⚠️',
        message: `You have exceeded your "${category}" budget category limit of $${targetBudget.limitAmount}. Current spend: $${totalSpent}.`,
        type: 'warning',
        date: new Date().toISOString(),
        read: false
      });
    } else if (totalSpent >= targetBudget.limitAmount * 0.8) {
      db.notifications.push({
        id: `notif-${Date.now()}`,
        userId: user.id,
        title: 'Budget Threshold Reached ⚠️',
        message: `Your monthly spending on "${category}" has reached 80% of your budget limit ($${targetBudget.limitAmount}). Current spend: $${totalSpent}.`,
        type: 'warning',
        date: new Date().toISOString(),
        read: false
      });
    }
  }

  writeDB(db);
  res.json(db.expenses[index]);
});

app.get('/api/goals', authenticate, (req, res) => {
  const user = (req as any).user;
  const db = readDB();
  const userGoals = db.goals ? db.goals.filter(g => g.userId === user.id) : [];
  res.json(userGoals);
});

app.post('/api/goals', authenticate, (req, res) => {
  const user = (req as any).user;
  const { name, targetAmount, currentAmount, targetDate, category } = req.body;
  if (!name || isNaN(Number(targetAmount)) || Number(targetAmount) <= 0 || !targetDate) {
    res.status(400).json({ error: 'Valid goal name, target amount, and target date are required.' });
    return;
  }
  const db = readDB();
  if (!db.goals) db.goals = [];
  const newGoal = {
    id: `goal-${Date.now()}`,
    userId: user.id,
    name,
    targetAmount: Number(targetAmount),
    currentAmount: Number(currentAmount || 0),
    targetDate,
    category: category || 'General',
    createdAt: new Date().toISOString()
  };
  db.goals.push(newGoal);

  // Notification for goals
  db.notifications.push({
    id: `notif-${Date.now()}`,
    userId: user.id,
    title: 'New Savings Goal Created 🎯',
    message: `Goal set: "${name}" with target of $${targetAmount} by ${targetDate}.`,
    type: 'success',
    date: new Date().toISOString(),
    read: false
  });

  writeDB(db);
  res.status(201).json(newGoal);
});

app.put('/api/goals/:id', authenticate, (req, res) => {
  const user = (req as any).user;
  const { id } = req.params;
  const { name, targetAmount, currentAmount, targetDate, category } = req.body;
  const db = readDB();
  if (!db.goals) db.goals = [];
  const index = db.goals.findIndex(g => g.id === id && g.userId === user.id);
  if (index === -1) {
    res.status(404).json({ error: 'Savings goal not found.' });
    return;
  }

  const prevGoal = db.goals[index];
  const updatedGoal = {
    ...prevGoal,
    name: name !== undefined ? name : prevGoal.name,
    targetAmount: targetAmount !== undefined ? Number(targetAmount) : prevGoal.targetAmount,
    currentAmount: currentAmount !== undefined ? Number(currentAmount) : prevGoal.currentAmount,
    targetDate: targetDate !== undefined ? targetDate : prevGoal.targetDate,
    category: category !== undefined ? category : prevGoal.category
  };

  // Check if completed
  if (updatedGoal.currentAmount >= updatedGoal.targetAmount && prevGoal.currentAmount < prevGoal.targetAmount) {
    db.notifications.push({
      id: `notif-${Date.now()}`,
      userId: user.id,
      title: 'Goal Achieved! 🏆',
      message: `Congratulations! You have successfully reached your savings goal of $${updatedGoal.targetAmount} for "${updatedGoal.name}"! Badge Unlocked: Savings Champion!`,
      type: 'success',
      date: new Date().toISOString(),
      read: false
    });
  }

  db.goals[index] = updatedGoal;
  writeDB(db);
  res.json(updatedGoal);
});

app.delete('/api/goals/:id', authenticate, (req, res) => {
  const user = (req as any).user;
  const { id } = req.params;
  const db = readDB();
  if (!db.goals) db.goals = [];
  const index = db.goals.findIndex(g => g.id === id && g.userId === user.id);
  if (index === -1) {
    res.status(404).json({ error: 'Savings goal not found.' });
    return;
  }
  db.goals.splice(index, 1);
  writeDB(db);
  res.json({ success: true });
});

// 6. AI Advice & Recommendations via Gemini
app.get('/api/ai/analyze', authenticate, async (req, res) => {
  const user = (req as any).user;
  const db = readDB();

  // Filter records
  const userIncome = db.income.filter(inc => inc.userId === user.id);
  const userExpenses = db.expenses.filter(exp => exp.userId === user.id);
  const userBudgets = db.budgets.filter(b => b.userId === user.id);

  // Group by category and month
  const totalIncomeVal = userIncome.reduce((sum, item) => sum + item.amount, 0);
  const totalExpensesVal = userExpenses.reduce((sum, item) => sum + item.amount, 0);

  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY') {
    // Return a beautiful mocked/fallback analysis if the key isn't active/supplied yet
    res.json({
      tips: [
        "Create an emergency fund to cover at least three to six months of vital living costs.",
        "Consider using the 50/30/20 budget framework: 50% needs, 30% wants, and 20% savings.",
        "Review automatic recurring subscriptions monthly to cancel any unused utilities."
      ],
      reductions: [
        { category: "Food", currentAmount: 450, recommendedAmount: 380, reason: "By swapping out restaurant dining for prepared meal planning, you can easily save 15%." },
        { category: "Shopping", currentAmount: 650, recommendedAmount: 400, reason: "Shopping spending is elevated due to tech accessories. Instituting a 48-hour cool-off period helps decrease impulsive luxury purchases." }
      ],
      predictions: {
        sixMonthSavings: (totalIncomeVal - totalExpensesVal > 0 ? (totalIncomeVal - totalExpensesVal) * 6 : 4500),
        trendAnalysis: "Your current saving behavior shows high financial prudence. June has a generous saving rate, but luxury buying is high. Maintaining this structure will build deep financial freedom.",
        milestones: [
          "Establish $10k financial freedom shield within 4 months.",
          "Limit recreational shopping to under $350 each month."
        ]
      }
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({ apiKey: key });

    // Prepare data summaries for the prompt
    const incomeDataStr = JSON.stringify(userIncome.map(i => ({ amount: i.amount, category: i.category, date: i.date, desc: i.description })));
    const expenseDataStr = JSON.stringify(userExpenses.map(e => ({ amount: e.amount, category: e.category, date: e.date, desc: e.description })));
    const budgetDataStr = JSON.stringify(userBudgets.map(b => ({ category: b.category, limit: b.limitAmount })));

    const prompt = `You are the core intelligence of "Budget Planning Agent", a highly polished Personal Finance Advisory AI.
Analyze the financial records of our user named "${user.name}".

Here is their financial profile:
Total Income List: ${incomeDataStr}
Total Expense List: ${expenseDataStr}
Set Budgets per category: ${budgetDataStr}

Task:
1. Generate exactly 3 highly personalized, context-aware, clever budgeting tips based strictly on their records.
2. Spot high-spending categories or cases where budgets are breached (or nearly breached) and suggest exact category expense reductions. For each reduction, suggest a realistic recommendedAmount (less than currentAmount) and a custom helpful reason.
3. Predict potential future savings (like 6-month aggregate savings), write a brief trend analysis, and propose 2-3 specific personal financial milestones they should chase.

You MUST respond ONLY with a valid, clean JSON object. Do not wrap the JSON inside markdown (no \`\`\`json blocks, no leading/trailing commentary). The output must be immediately parseable by JSON.parse.

Use the exact JSON structure:
{
  "tips": [
    "string tip 1",
    "string tip 2",
    "string tip 3"
  ],
  "reductions": [
    {
      "category": "category name",
      "currentAmount": number,
      "recommendedAmount": number,
      "reason": "specific clear reason why and how to lower this"
    }
  ],
  "predictions": {
    "sixMonthSavings": number,
    "trendAnalysis": "detailed analysis of spending pattern trend...",
    "milestones": [
      "milestone 1 text",
      "milestone 2 text"
    ]
  }
}
Keep recommendations grounded in their actual numbers. Ensure total amounts represent real sums from their logs. If expense exceeds income, recommend immediate emergency actions.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    let text = response.text || '';
    // Clean potential markdown wrap
    text = text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();

    const analysis = JSON.parse(text);
    res.json(analysis);
  } catch (error) {
    console.error('Gemini API Error:', error);
    // Secure fallback
    res.json({
      tips: [
        "Start an emergency fund to cover at least three to six months of expenses.",
        "Use the 50/30/20 rule: 50% needs, 30% wants, and 20% savings.",
        "Check your subscriptions and cancel any you don't actively use."
      ],
      reductions: [
        { category: "Food", currentAmount: 450, recommendedAmount: 350, reason: "Cooking meals at home instead of eating out can save substantial money." }
      ],
      predictions: {
        sixMonthSavings: 5000,
        trendAnalysis: "Your spending is in line, but food and shopping are high. Stabilizing these categories will speed up your long-term wealth growth.",
        milestones: [
          "Save an extra $500 next month by deferring discretionary shopping.",
          "Maintain a positive cash flow ratio for 3 consecutive months."
        ]
      }
    });
  }
});


// Serve static Vite files or configure SPA Fallback
if (process.env.NODE_ENV !== 'production') {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  const distPath = path.join(process.cwd(), 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
