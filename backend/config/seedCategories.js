import Category from '../models/Category.js';

const defaultCategories = [
  // Expense Categories
  { name: 'Food', icon: 'Utensils', color: '#EF4444', type: 'expense', userId: null, isCustom: false },
  { name: 'Transport', icon: 'Car', color: '#3B82F6', type: 'expense', userId: null, isCustom: false },
  { name: 'Fuel', icon: 'Fuel', color: '#F59E0B', type: 'expense', userId: null, isCustom: false },
  { name: 'Rent', icon: 'Home', color: '#10B981', type: 'expense', userId: null, isCustom: false },
  { name: 'Shopping', icon: 'ShoppingBag', color: '#EC4899', type: 'expense', userId: null, isCustom: false },
  { name: 'Medical', icon: 'HeartPulse', color: '#F43F5E', type: 'expense', userId: null, isCustom: false },
  { name: 'Travel', icon: 'Plane', color: '#06B6D4', type: 'expense', userId: null, isCustom: false },
  { name: 'Entertainment', icon: 'Film', color: '#8B5CF6', type: 'expense', userId: null, isCustom: false },
  { name: 'Education', icon: 'GraduationCap', color: '#6366F1', type: 'expense', userId: null, isCustom: false },
  { name: 'Bills', icon: 'Receipt', color: '#EAB308', type: 'expense', userId: null, isCustom: false },
  { name: 'Subscriptions', icon: 'CalendarDays', color: '#A855F7', type: 'expense', userId: null, isCustom: false },
  { name: 'Gaming', icon: 'Gamepad2', color: '#FF7849', type: 'expense', userId: null, isCustom: false },
  { name: 'Investment', icon: 'TrendingUp', color: '#14B8A6', type: 'expense', userId: null, isCustom: false },
  { name: 'Savings', icon: 'PiggyBank', color: '#22C55E', type: 'expense', userId: null, isCustom: false },
  { name: 'Miscellaneous', icon: 'HelpCircle', color: '#6B7280', type: 'expense', userId: null, isCustom: false },

  // Income Categories
  { name: 'Salary', icon: 'Briefcase', color: '#10B981', type: 'income', userId: null, isCustom: false },
  { name: 'Freelance', icon: 'Laptop', color: '#06B6D4', type: 'income', userId: null, isCustom: false },
  { name: 'Bonus', icon: 'Award', color: '#F59E0B', type: 'income', userId: null, isCustom: false },
  { name: 'Interest', icon: 'Percent', color: '#6366F1', type: 'income', userId: null, isCustom: false },
  { name: 'Cashback', icon: 'CircleDollarSign', color: '#EC4899', type: 'income', userId: null, isCustom: false },
  { name: 'Investments', icon: 'TrendingUp', color: '#14B8A6', type: 'income', userId: null, isCustom: false },
  { name: 'Other', icon: 'HelpCircle', color: '#6B7280', type: 'income', userId: null, isCustom: false }
];

export const seedCategories = async () => {
  try {
    const count = await Category.countDocuments({ userId: null });
    if (count === 0) {
      await Category.insertMany(defaultCategories);
      console.log('Default categories seeded successfully.');
    }
  } catch (error) {
    console.error('Error seeding categories:', error.message);
  }
};
