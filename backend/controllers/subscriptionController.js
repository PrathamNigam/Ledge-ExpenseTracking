import Subscription from '../models/Subscription.js';

// @desc    Get all active/inactive subscriptions
// @route   GET /api/subscriptions
// @access  Private
export const getSubscriptions = async (req, res) => {
  try {
    const subscriptions = await Subscription.find({ userId: req.user._id });
    res.json(subscriptions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a subscription
// @route   POST /api/subscriptions
// @access  Private
export const createSubscription = async (req, res) => {
  const { name, amount, billingCycle, nextPaymentDate, provider, isActive = true } = req.body;

  if (!name || !amount || !nextPaymentDate) {
    return res.status(400).json({ message: 'Name, amount, and nextPaymentDate are required' });
  }

  try {
    const subscription = await Subscription.create({
      userId: req.user._id,
      name,
      amount,
      billingCycle: billingCycle || 'monthly',
      nextPaymentDate,
      provider: provider || 'Other',
      isActive
    });

    res.status(201).json(subscription);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a subscription
// @route   PUT /api/subscriptions/:id
// @access  Private
export const updateSubscription = async (req, res) => {
  try {
    const sub = await Subscription.findOne({ _id: req.params.id, userId: req.user._id });
    if (!sub) {
      return res.status(404).json({ message: 'Subscription not found' });
    }

    const { name, amount, billingCycle, nextPaymentDate, provider, isActive } = req.body;

    sub.name = name ?? sub.name;
    sub.amount = amount ?? sub.amount;
    sub.billingCycle = billingCycle ?? sub.billingCycle;
    sub.nextPaymentDate = nextPaymentDate ?? sub.nextPaymentDate;
    sub.provider = provider ?? sub.provider;
    sub.isActive = isActive ?? sub.isActive;

    const updatedSub = await sub.save();
    res.json(updatedSub);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a subscription
// @route   DELETE /api/subscriptions/:id
// @access  Private
export const deleteSubscription = async (req, res) => {
  try {
    const sub = await Subscription.findOne({ _id: req.params.id, userId: req.user._id });
    if (!sub) {
      return res.status(404).json({ message: 'Subscription not found' });
    }

    await sub.deleteOne();
    res.json({ message: 'Subscription removed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
