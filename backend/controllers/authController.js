import User from '../models/User.js';
import Expense from '../models/Expense.js';
import Income from '../models/Income.js';
import Category from '../models/Category.js';
import Budget from '../models/Budget.js';
import Goal from '../models/Goal.js';
import Subscription from '../models/Subscription.js';
import EMI from '../models/EMI.js';
import Notification from '../models/Notification.js';
import jwt from 'jsonwebtoken';

// Helper to generate JWT token
const generateToken = (id, rememberMe) => {
  return jwt.sign(
    { id }, 
    process.env.JWT_SECRET || 'fallback_secret_key', 
    { expiresIn: rememberMe ? '30d' : '1d' }
  );
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  const { username, email, password } = req.body;

  try {
    // Restrict registration to allowed emails if configured
    const allowedEmails = process.env.ALLOWED_EMAILS 
      ? process.env.ALLOWED_EMAILS.split(',').map(e => e.trim().toLowerCase()) 
      : [];

    if (allowedEmails.length > 0 && !allowedEmails.includes(email.toLowerCase())) {
      return res.status(403).json({ message: 'Registration is restricted on this hosted instance.' });
    }

    const userExists = await User.findOne({ $or: [{ email }, { username }] });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email or username' });
    }

    const user = await User.create({
      username,
      email,
      password
    });

    if (user) {
      const token = generateToken(user._id, false);
      res.status(201).json({
        _id: user._id,
        username: user.username,
        email: user.email,
        currency: user.currency,
        theme: user.theme,
        language: user.language,
        dateFormat: user.dateFormat,
        timeFormat: user.timeFormat,
        token
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Login user & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res) => {
  const { email, password, rememberMe } = req.body;

  try {
    const user = await User.findOne({ email });
    if (user && (await user.comparePassword(password))) {
      const token = generateToken(user._id, rememberMe);
      res.json({
        _id: user._id,
        username: user.username,
        email: user.email,
        currency: user.currency,
        theme: user.theme,
        language: user.language,
        dateFormat: user.dateFormat,
        timeFormat: user.timeFormat,
        token
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Forgot Password Mock
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found with this email' });
    }

    // Since this is a production-quality local/portfolio project, we'll return a simulated link and success.
    res.status(200).json({ 
      message: 'Password reset link sent to your email (simulated).',
      resetLink: `/reset-password?token=${generateToken(user._id, false)}` 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user profile & preferences
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.username = req.body.username || user.username;
      user.email = req.body.email || user.email;
      user.currency = req.body.currency || user.currency;
      user.theme = req.body.theme || user.theme;
      user.language = req.body.language || user.language;
      user.dateFormat = req.body.dateFormat || user.dateFormat;
      user.timeFormat = req.body.timeFormat || user.timeFormat;

      if (req.body.password) {
        user.password = req.body.password;
      }

      const updatedUser = await user.save();
      const token = generateToken(updatedUser._id, false);

      res.json({
        _id: updatedUser._id,
        username: updatedUser.username,
        email: updatedUser.email,
        currency: updatedUser.currency,
        theme: updatedUser.theme,
        language: updatedUser.language,
        dateFormat: updatedUser.dateFormat,
        timeFormat: updatedUser.timeFormat,
        token
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete user account and all financial data
// @route   DELETE /api/auth/delete-account
// @access  Private
export const deleteAccount = async (req, res) => {
  try {
    const userId = req.user._id;

    // Delete all documents linked to the user
    await Expense.deleteMany({ userId });
    await Income.deleteMany({ userId });
    await Category.deleteMany({ userId }); // custom categories
    await Budget.deleteMany({ userId });
    await Goal.deleteMany({ userId });
    await Subscription.deleteMany({ userId });
    await EMI.deleteMany({ userId });
    await Notification.deleteMany({ userId });
    await User.findByIdAndDelete(userId);

    res.json({ message: 'Account and all financial records deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
