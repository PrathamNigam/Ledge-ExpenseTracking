import mongoose from 'mongoose';

const budgetSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  amount: {
    type: Number,
    required: [true, 'Budget amount is required'],
    min: [1, 'Amount must be at least 1']
  },
  period: {
    type: String,
    enum: ['daily', 'weekly', 'monthly'],
    required: [true, 'Budget period is required'],
    default: 'monthly'
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    default: null // null means overall budget
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required']
  }
}, {
  timestamps: true
});

const Budget = mongoose.model('Budget', budgetSchema);
export default Budget;
