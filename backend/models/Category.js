import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Category name is required'],
    trim: true
  },
  icon: {
    type: String,
    required: [true, 'Icon is required'],
    default: 'HelpCircle'
  },
  color: {
    type: String,
    required: [true, 'Color is required'],
    default: '#9ca3af'
  },
  type: {
    type: String,
    enum: ['expense', 'income'],
    required: [true, 'Category type is required']
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null // null means system default category
  },
  isCustom: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Avoid duplicate category names for the same user or system defaults
categorySchema.index({ name: 1, userId: 1, type: 1 }, { unique: true });

const Category = mongoose.model('Category', categorySchema);
export default Category;
