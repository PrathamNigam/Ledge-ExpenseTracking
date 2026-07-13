import mongoose from 'mongoose';

const emiSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: [true, 'EMI/Loan name is required'],
    trim: true
  },
  totalAmount: {
    type: Number,
    required: [true, 'Total loan/EMI amount is required'],
    min: [1, 'Amount must be greater than 0']
  },
  remainingAmount: {
    type: Number,
    required: [true, 'Remaining amount is required'],
    min: [0, 'Remaining amount cannot be negative']
  },
  interestRate: {
    type: Number,
    required: [true, 'Interest rate is required'],
    min: [0, 'Interest rate cannot be negative']
  },
  monthlyInstallment: {
    type: Number,
    required: [true, 'Monthly installment amount is required'],
    min: [0.01, 'Installment must be greater than 0']
  },
  nextDueDate: {
    type: Date,
    required: [true, 'Next due date is required']
  },
  totalMonths: {
    type: Number,
    required: [true, 'Total months duration is required'],
    min: [1, 'Duration must be at least 1 month']
  },
  completedMonths: {
    type: Number,
    default: 0,
    min: [0, 'Completed months cannot be negative']
  }
}, {
  timestamps: true
});

const EMI = mongoose.model('EMI', emiSchema);
export default EMI;
