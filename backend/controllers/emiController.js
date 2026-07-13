import EMI from '../models/EMI.js';

// @desc    Get all active EMIs
// @route   GET /api/emis
// @access  Private
export const getEMIs = async (req, res) => {
  try {
    const emis = await EMI.find({ userId: req.user._id });
    res.json(emis);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a new EMI record
// @route   POST /api/emis
// @access  Private
export const createEMI = async (req, res) => {
  const {
    name,
    totalAmount,
    remainingAmount,
    interestRate,
    monthlyInstallment,
    nextDueDate,
    totalMonths,
    completedMonths = 0
  } = req.body;

  if (!name || !totalAmount || !remainingAmount || !interestRate || !monthlyInstallment || !nextDueDate || !totalMonths) {
    return res.status(400).json({ message: 'All EMI parameters are required' });
  }

  try {
    const emi = await EMI.create({
      userId: req.user._id,
      name,
      totalAmount,
      remainingAmount,
      interestRate,
      monthlyInstallment,
      nextDueDate,
      totalMonths,
      completedMonths
    });

    res.status(201).json(emi);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update EMI details (e.g. record a payment, modify rates)
// @route   PUT /api/emis/:id
// @access  Private
export const updateEMI = async (req, res) => {
  try {
    const emi = await EMI.findOne({ _id: req.params.id, userId: req.user._id });
    if (!emi) {
      return res.status(404).json({ message: 'EMI record not found' });
    }

    const {
      name,
      totalAmount,
      remainingAmount,
      interestRate,
      monthlyInstallment,
      nextDueDate,
      totalMonths,
      completedMonths
    } = req.body;

    emi.name = name ?? emi.name;
    emi.totalAmount = totalAmount ?? emi.totalAmount;
    emi.remainingAmount = remainingAmount ?? emi.remainingAmount;
    emi.interestRate = interestRate ?? emi.interestRate;
    emi.monthlyInstallment = monthlyInstallment ?? emi.monthlyInstallment;
    emi.nextDueDate = nextDueDate ?? emi.nextDueDate;
    emi.totalMonths = totalMonths ?? emi.totalMonths;
    emi.completedMonths = completedMonths ?? emi.completedMonths;

    const updatedEMI = await emi.save();
    res.json(updatedEMI);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete EMI
// @route   DELETE /api/emis/:id
// @access  Private
export const deleteEMI = async (req, res) => {
  try {
    const emi = await EMI.findOne({ _id: req.params.id, userId: req.user._id });
    if (!emi) {
      return res.status(404).json({ message: 'EMI record not found' });
    }

    await emi.deleteOne();
    res.json({ message: 'EMI record removed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
