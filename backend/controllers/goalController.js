import Goal from '../models/Goal.js';
import Notification from '../models/Notification.js';

// @desc    Get all savings goals
// @route   GET /api/goals
// @access  Private
export const getGoals = async (req, res) => {
  try {
    const goals = await Goal.find({ userId: req.user._id });
    res.json(goals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a savings goal
// @route   POST /api/goals
// @access  Private
export const createGoal = async (req, res) => {
  const { name, targetAmount, currentAmount = 0, targetDate, category } = req.body;

  if (!name || !targetAmount || !targetDate) {
    return res.status(400).json({ message: 'Name, targetAmount, and targetDate are required' });
  }

  try {
    const goal = await Goal.create({
      userId: req.user._id,
      name,
      targetAmount,
      currentAmount,
      targetDate,
      category: category || 'Savings'
    });

    // Check if goal is already completed on creation (if current >= target)
    if (goal.currentAmount >= goal.targetAmount) {
      await Notification.create({
        userId: req.user._id,
        title: `Goal Achieved! 🎉`,
        message: `Congratulations! You've achieved your savings goal: "${goal.name}" by saving ${goal.currentAmount}/${goal.targetAmount}!`,
        type: 'goal'
      });
    }

    res.status(201).json(goal);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a savings goal (add funds or change targets)
// @route   PUT /api/goals/:id
// @access  Private
export const updateGoal = async (req, res) => {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, userId: req.user._id });
    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }

    const { name, targetAmount, currentAmount, targetDate, category } = req.body;
    
    const wasAchieved = goal.currentAmount >= goal.targetAmount;

    goal.name = name ?? goal.name;
    goal.targetAmount = targetAmount ?? goal.targetAmount;
    goal.currentAmount = currentAmount ?? goal.currentAmount;
    goal.targetDate = targetDate ?? goal.targetDate;
    goal.category = category ?? goal.category;

    const updatedGoal = await goal.save();
    const isNowAchieved = updatedGoal.currentAmount >= updatedGoal.targetAmount;

    // Trigger notification if newly achieved
    if (!wasAchieved && isNowAchieved) {
      await Notification.create({
        userId: req.user._id,
        title: `Goal Achieved! 🎉`,
        message: `Congratulations! You've achieved your savings goal: "${updatedGoal.name}" by saving ${updatedGoal.currentAmount}/${updatedGoal.targetAmount}!`,
        type: 'goal'
      });
    }

    res.json(updatedGoal);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a savings goal
// @route   DELETE /api/goals/:id
// @access  Private
export const deleteGoal = async (req, res) => {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, userId: req.user._id });
    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }

    await goal.deleteOne();
    res.json({ message: 'Savings goal removed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
