import Budget from '../models/Budget.js';

// @desc    Get all budgets with active spending summaries
// @route   GET /api/budgets
// @access  Private
export const getBudgets = async (req, res) => {
  try {
    const budgets = await Budget.find({ userId: req.user._id }).populate('category');
    res.json(budgets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create or update a budget
// @route   POST /api/budgets
// @access  Private
export const createOrUpdateBudget = async (req, res) => {
  const { amount, period, category, startDate, endDate } = req.body;

  if (!amount || !period || !startDate || !endDate) {
    return res.status(400).json({ message: 'Amount, period, startDate, and endDate are required' });
  }

  try {
    // Check if an identical budget structure exists (same period, same category/null)
    const filter = {
      userId: req.user._id,
      period,
      category: category || null
    };

    const update = {
      amount,
      startDate,
      endDate
    };

    // Use findOneAndUpdate to easily Upsert a budget
    const budget = await Budget.findOneAndUpdate(
      filter, 
      { ...filter, ...update }, 
      { new: true, upsert: true, runValidators: true }
    ).populate('category');

    res.status(201).json(budget);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a budget
// @route   DELETE /api/budgets/:id
// @access  Private
export const deleteBudget = async (req, res) => {
  try {
    const budget = await Budget.findOne({ _id: req.params.id, userId: req.user._id });
    if (!budget) {
      return res.status(404).json({ message: 'Budget not found' });
    }

    await budget.deleteOne();
    res.json({ message: 'Budget removed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
