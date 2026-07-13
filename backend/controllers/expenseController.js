import Expense from '../models/Expense.js';
import Budget from '../models/Budget.js';
import Notification from '../models/Notification.js';
import Category from '../models/Category.js';

// Helper to check budgets and generate notifications if exceeded
const checkBudgets = async (userId, dateStr) => {
  try {
    const date = new Date(dateStr);
    
    // Find all budgets for this user where date is within startDate and endDate
    const budgets = await Budget.find({
      userId,
      startDate: { $lte: date },
      endDate: { $gte: date }
    }).populate('category');

    for (const budget of budgets) {
      const query = {
        userId,
        date: { $gte: budget.startDate, $lte: budget.endDate }
      };
      
      if (budget.category) {
        query.category = budget.category._id;
      }
      
      const expenses = await Expense.find(query);
      const totalSpent = expenses.reduce((acc, curr) => acc + curr.amount, 0);
      const percentUsed = (totalSpent / budget.amount) * 100;
      
      let title = '';
      let message = '';
      let triggerAlert = false;
      let alertType = '';

      if (percentUsed >= 100) {
        title = `Budget Exceeded: ${budget.category ? budget.category.name : 'Overall'}`;
        message = budget.category 
          ? `You have exceeded your ${budget.period} budget for ${budget.category.name}. Spent: ${totalSpent} / ${budget.amount}`
          : `You have exceeded your overall ${budget.period} budget. Spent: ${totalSpent} / ${budget.amount}`;
        triggerAlert = true;
        alertType = '100';
      } else if (percentUsed >= 80) {
        title = `Budget Warning: ${budget.category ? budget.category.name : 'Overall'}`;
        message = budget.category
          ? `You have reached ${percentUsed.toFixed(0)}% of your ${budget.period} budget for ${budget.category.name}. Spent: ${totalSpent} / ${budget.amount}`
          : `You have reached ${percentUsed.toFixed(0)}% of your overall ${budget.period} budget. Spent: ${totalSpent} / ${budget.amount}`;
        triggerAlert = true;
        alertType = '80';
      }

      if (triggerAlert) {
        // Prevent duplicate alerts of the same level within 12 hours for this budget
        const startWindow = new Date(Date.now() - 12 * 60 * 60 * 1000);
        const recentNotif = await Notification.findOne({
          userId,
          type: 'budget_alert',
          title,
          message: { $regex: alertType },
          createdAt: { $gte: startWindow }
        });

        if (!recentNotif) {
          await Notification.create({
            userId,
            title,
            message,
            type: 'budget_alert'
          });
        }
      }
    }
  } catch (error) {
    console.error('Error checking budgets:', error);
  }
};

// @desc    Get all expenses (with search, pagination, multi-filtering & sorting)
// @route   GET /api/expenses
// @access  Private
export const getExpenses = async (req, res) => {
  const { 
    search, 
    category, 
    paymentMethod, 
    startDate, 
    endDate, 
    amountMin, 
    amountMax,
    tag,
    sort, 
    page = 1, 
    limit = 10 
  } = req.query;

  try {
    const query = { userId: req.user._id };

    // Search filter (description, notes, tags)
    if (search) {
      query.$or = [
        { description: { $regex: search, $options: 'i' } },
        { notes: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } }
      ];
    }

    // Category filter
    if (category) {
      query.category = category;
    }

    // Payment method filter
    if (paymentMethod) {
      query.paymentMethod = paymentMethod;
    }

    // Date range filter
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    // Amount range filter
    if (amountMin || amountMax) {
      query.amount = {};
      if (amountMin) query.amount.$gte = Number(amountMin);
      if (amountMax) query.amount.$lte = Number(amountMax);
    }

    // Tag filter
    if (tag) {
      query.tags = tag;
    }

    // Sorting
    let sortOptions = { date: -1, createdAt: -1 };
    if (sort) {
      const [field, order] = sort.split(':');
      sortOptions = { [field]: order === 'desc' ? -1 : 1 };
    }

    // Pagination
    const skip = (Number(page) - 1) * Number(limit);
    const total = await Expense.countDocuments(query);
    
    const expenses = await Expense.find(query)
      .populate('category')
      .sort(sortOptions)
      .skip(skip)
      .limit(Number(limit));

    res.json({
      expenses,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get expense by ID
// @route   GET /api/expenses/:id
// @access  Private
export const getExpenseById = async (req, res) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, userId: req.user._id }).populate('category');
    if (expense) {
      res.json(expense);
    } else {
      res.status(404).json({ message: 'Expense not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a new expense
// @route   POST /api/expenses
// @access  Private
export const createExpense = async (req, res) => {
  const {
    amount,
    category,
    description,
    paymentMethod,
    date,
    time,
    notes,
    tags,
    receiptImage,
    location,
    recurring,
    recurringInterval
  } = req.body;

  if (!amount || !category || !description || !date) {
    return res.status(400).json({ message: 'Amount, category, description, and date are required' });
  }

  try {
    const expense = await Expense.create({
      userId: req.user._id,
      amount,
      category,
      description,
      paymentMethod,
      date,
      time,
      notes,
      tags,
      receiptImage,
      location,
      recurring,
      recurringInterval
    });

    const populatedExpense = await expense.populate('category');

    // Run async budget alert checks
    await checkBudgets(req.user._id, date);

    res.status(201).json(populatedExpense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update expense details
// @route   PUT /api/expenses/:id
// @access  Private
export const updateExpense = async (req, res) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, userId: req.user._id });

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    const {
      amount,
      category,
      description,
      paymentMethod,
      date,
      time,
      notes,
      tags,
      receiptImage,
      location,
      recurring,
      recurringInterval
    } = req.body;

    expense.amount = amount ?? expense.amount;
    expense.category = category ?? expense.category;
    expense.description = description ?? expense.description;
    expense.paymentMethod = paymentMethod ?? expense.paymentMethod;
    expense.date = date ?? expense.date;
    expense.time = time ?? expense.time;
    expense.notes = notes ?? expense.notes;
    expense.tags = tags ?? expense.tags;
    expense.receiptImage = receiptImage ?? expense.receiptImage;
    expense.location = location ?? expense.location;
    expense.recurring = recurring ?? expense.recurring;
    expense.recurringInterval = recurringInterval ?? expense.recurringInterval;

    const updatedExpense = await expense.save();
    const populatedExpense = await updatedExpense.populate('category');

    // Recheck budgets
    await checkBudgets(req.user._id, expense.date);

    res.json(populatedExpense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete expense
// @route   DELETE /api/expenses/:id
// @access  Private
export const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, userId: req.user._id });
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    await expense.deleteOne();
    res.json({ message: 'Expense removed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Duplicate an expense (Quick copy)
// @route   POST /api/expenses/:id/duplicate
// @access  Private
export const duplicateExpense = async (req, res) => {
  try {
    const baseExpense = await Expense.findOne({ _id: req.params.id, userId: req.user._id });
    if (!baseExpense) {
      return res.status(404).json({ message: 'Base expense not found' });
    }

    const newExpense = await Expense.create({
      userId: req.user._id,
      amount: baseExpense.amount,
      category: baseExpense.category,
      description: `${baseExpense.description} (Copy)`,
      paymentMethod: baseExpense.paymentMethod,
      date: new Date(), // Set duplicated date to today by default
      time: baseExpense.time,
      notes: baseExpense.notes,
      tags: baseExpense.tags,
      receiptImage: baseExpense.receiptImage,
      location: baseExpense.location,
      recurring: baseExpense.recurring,
      recurringInterval: baseExpense.recurringInterval
    });

    const populatedExpense = await newExpense.populate('category');
    await checkBudgets(req.user._id, newExpense.date);

    res.status(201).json(populatedExpense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
