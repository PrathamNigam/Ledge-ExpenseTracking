import Income from '../models/Income.js';

// @desc    Get all income transactions (with search, range & date filters)
// @route   GET /api/income
// @access  Private
export const getIncomes = async (req, res) => {
  const { search, category, startDate, endDate, page = 1, limit = 10 } = req.query;

  try {
    const query = { userId: req.user._id };

    if (search) {
      query.description = { $regex: search, $options: 'i' };
    }

    if (category) {
      query.category = category;
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Income.countDocuments(query);
    const incomes = await Income.find(query)
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({
      incomes,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get income by ID
// @route   GET /api/income/:id
// @access  Private
export const getIncomeById = async (req, res) => {
  try {
    const income = await Income.findOne({ _id: req.params.id, userId: req.user._id });
    if (income) {
      res.json(income);
    } else {
      res.status(404).json({ message: 'Income not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a new income
// @route   POST /api/income
// @access  Private
export const createIncome = async (req, res) => {
  const { amount, category, description, date, notes } = req.body;

  if (!amount || !category || !description || !date) {
    return res.status(400).json({ message: 'Amount, category, description, and date are required' });
  }

  try {
    const income = await Income.create({
      userId: req.user._id,
      amount,
      category,
      description,
      date,
      notes
    });

    res.status(201).json(income);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update income
// @route   PUT /api/income/:id
// @access  Private
export const updateIncome = async (req, res) => {
  try {
    const income = await Income.findOne({ _id: req.params.id, userId: req.user._id });

    if (!income) {
      return res.status(404).json({ message: 'Income not found' });
    }

    const { amount, category, description, date, notes } = req.body;

    income.amount = amount ?? income.amount;
    income.category = category ?? income.category;
    income.description = description ?? income.description;
    income.date = date ?? income.date;
    income.notes = notes ?? income.notes;

    const updatedIncome = await income.save();
    res.json(updatedIncome);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete income
// @route   DELETE /api/income/:id
// @access  Private
export const deleteIncome = async (req, res) => {
  try {
    const income = await Income.findOne({ _id: req.params.id, userId: req.user._id });
    if (!income) {
      return res.status(404).json({ message: 'Income not found' });
    }

    await income.deleteOne();
    res.json({ message: 'Income removed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
