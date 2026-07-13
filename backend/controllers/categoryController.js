import Category from '../models/Category.js';

// @desc    Get all categories (system defaults + user custom categories)
// @route   GET /api/categories
// @access  Private
export const getCategories = async (req, res) => {
  try {
    const categories = await Category.find({
      $or: [
        { userId: null }, // default categories
        { userId: req.user._id } // user custom categories
      ]
    }).sort({ isCustom: 1, name: 1 });

    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a custom category
// @route   POST /api/categories
// @access  Private
export const createCategory = async (req, res) => {
  const { name, icon, color, type } = req.body;

  if (!name || !icon || !color || !type) {
    return res.status(400).json({ message: 'All category fields are required (name, icon, color, type)' });
  }

  try {
    const exists = await Category.findOne({
      name: { $regex: new RegExp(`^${name}$`, 'i') },
      userId: req.user._id,
      type
    });

    if (exists) {
      return res.status(400).json({ message: 'Category already exists' });
    }

    const category = await Category.create({
      name,
      icon,
      color,
      type,
      userId: req.user._id,
      isCustom: true
    });

    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete custom category
// @route   DELETE /api/categories/:id
// @access  Private
export const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findOne({ _id: req.params.id, userId: req.user._id });
    
    if (!category) {
      return res.status(404).json({ message: 'Category not found or you are not authorized to delete it' });
    }

    await category.deleteOne();
    res.json({ message: 'Category removed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
