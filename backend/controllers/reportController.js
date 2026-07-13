import Expense from '../models/Expense.js';
import Income from '../models/Income.js';

// Helper to escape CSV strings
const escapeCSV = (val) => {
  if (val === undefined || val === null) return '';
  let str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    str = str.replace(/"/g, '""');
    return `"${str}"`;
  }
  return str;
};

// @desc    Get monthly/yearly summary data
// @route   GET /api/reports/summary
// @access  Private
export const getSummary = async (req, res) => {
  const { year = new Date().getFullYear(), month } = req.query;

  try {
    const userId = req.user._id;
    let startDate, endDate;

    if (month) {
      // Month-specific range
      startDate = new Date(year, Number(month) - 1, 1);
      endDate = new Date(year, Number(month), 0, 23, 59, 59, 999);
    } else {
      // Full year range
      startDate = new Date(year, 0, 1);
      endDate = new Date(year, 11, 31, 23, 59, 59, 999);
    }

    const expenses = await Expense.find({
      userId,
      date: { $gte: startDate, $lte: endDate }
    }).populate('category');

    const incomes = await Income.find({
      userId,
      date: { $gte: startDate, $lte: endDate }
    });

    const totalExpense = expenses.reduce((acc, curr) => acc + curr.amount, 0);
    const totalIncome = incomes.reduce((acc, curr) => acc + curr.amount, 0);
    const netSavings = totalIncome - totalExpense;

    // Calculate category breakdown
    const categoryBreakdown = {};
    expenses.forEach(exp => {
      const catName = exp.category ? exp.category.name : 'Uncategorized';
      const catColor = exp.category ? exp.category.color : '#9ca3af';
      if (!categoryBreakdown[catName]) {
        categoryBreakdown[catName] = { amount: 0, color: catColor };
      }
      categoryBreakdown[catName].amount += exp.amount;
    });

    // Format breakdown for frontend charts
    const breakdownArray = Object.keys(categoryBreakdown).map(name => ({
      name,
      value: categoryBreakdown[name].amount,
      color: categoryBreakdown[name].color
    }));

    res.json({
      timeframe: month ? `${year}-${month}` : year,
      totalIncome,
      totalExpense,
      netSavings,
      categoryBreakdown: breakdownArray,
      expenseCount: expenses.length,
      incomeCount: incomes.length
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Export financial transactions as CSV / Excel table
// @route   GET /api/reports/export
// @access  Private
export const exportData = async (req, res) => {
  const { startDate, endDate } = req.query;

  try {
    const userId = req.user._id;
    const query = { userId };

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const expenses = await Expense.find(query).populate('category').sort({ date: -1 });
    const incomes = await Income.find(query).sort({ date: -1 });

    // Generate CSV Header
    let csvContent = 'Type,Date,Category,Description,Payment Method,Amount,Notes\n';

    // Add Income rows
    incomes.forEach(inc => {
      const dateStr = inc.date.toISOString().split('T')[0];
      csvContent += `Income,${dateStr},${escapeCSV(inc.category)},${escapeCSV(inc.description)},Bank Transfer,${inc.amount},${escapeCSV(inc.notes)}\n`;
    });

    // Add Expense rows
    expenses.forEach(exp => {
      const dateStr = exp.date.toISOString().split('T')[0];
      const catName = exp.category ? exp.category.name : 'Uncategorized';
      csvContent += `Expense,${dateStr},${escapeCSV(catName)},${escapeCSV(exp.description)},${escapeCSV(exp.paymentMethod)},${exp.amount},${escapeCSV(exp.notes)}\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=financial_report.csv');
    res.status(200).send(csvContent);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
