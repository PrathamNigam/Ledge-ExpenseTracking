import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { X, Loader2, Sparkles, Image as ImageIcon, MapPin, Repeat } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { queueOfflineTransaction } from '../utils/offlineSync';
import { getCategoryIcon } from '../utils/icons';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  transactionToEdit?: any; // If provided, we are in Edit Mode
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({ 
  isOpen, 
  onClose, 
  onSuccess, 
  transactionToEdit 
}) => {
  const { token, user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'expense' | 'income'>('expense');
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [aiClassifying, setAiClassifying] = useState(false);
  const [receiptBase64, setReceiptBase64] = useState<string>('');

  const isEditMode = !!transactionToEdit;

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm({
    defaultValues: {
      amount: '',
      category: '',
      description: '',
      paymentMethod: 'Cash',
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().split(' ')[0].substring(0, 5),
      notes: '',
      tags: '',
      locationAddress: '',
      recurring: false,
      recurringInterval: 'none'
    }
  });

  const descriptionValue = watch('description');
  const isRecurring = watch('recurring');

  // Fetch categories
  useEffect(() => {
    const fetchCats = async () => {
      if (!token) return;
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/categories`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.status === 401) {
          logout();
          return;
        }
        if (response.ok) {
          const data = await response.json();
          setCategories(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error(err);
      }
    };
    if (isOpen) {
      fetchCats();
    }
  }, [isOpen, token]);

  // Load edit values
  useEffect(() => {
    if (transactionToEdit && isOpen) {
      const isInc = transactionToEdit.paymentMethod === undefined; // Income doesn't have payment method in model
      setActiveTab(isInc ? 'income' : 'expense');
      
      setValue('amount', transactionToEdit.amount.toString());
      setValue('category', isInc ? transactionToEdit.category : (transactionToEdit.category?._id || transactionToEdit.category));
      setValue('description', transactionToEdit.description);
      setValue('date', new Date(transactionToEdit.date).toISOString().split('T')[0]);
      setValue('notes', transactionToEdit.notes || '');

      if (!isInc) {
        setValue('paymentMethod', transactionToEdit.paymentMethod || 'Cash');
        setValue('time', transactionToEdit.time || '');
        setValue('tags', transactionToEdit.tags?.join(', ') || '');
        setValue('locationAddress', transactionToEdit.location?.address || '');
        setValue('recurring', transactionToEdit.recurring || false);
        setValue('recurringInterval', transactionToEdit.recurringInterval || 'none');
        setReceiptBase64(transactionToEdit.receiptImage || '');
      }
    } else if (!isEditMode && isOpen) {
      reset({
        amount: '',
        category: '',
        description: '',
        paymentMethod: 'Cash',
        date: new Date().toISOString().split('T')[0],
        time: new Date().toTimeString().split(' ')[0].substring(0, 5),
        notes: '',
        tags: '',
        locationAddress: '',
        recurring: false,
        recurringInterval: 'none'
      });
      setReceiptBase64('');
    }
  }, [transactionToEdit, isOpen]);

  // AI Categorization on Description Blur
  const handleDescriptionBlur = async () => {
    if (activeTab !== 'expense' || !descriptionValue || descriptionValue.length < 3 || isEditMode) return;
    
    setAiClassifying(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/ai/categorize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ description: descriptionValue })
      });
      if (response.ok) {
        const data = await response.json();
        if (data.suggestedCategory?._id) {
          setValue('category', data.suggestedCategory._id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAiClassifying(false);
    }
  };

  // Handle Receipt File Upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setReceiptBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (data: any) => {
    setLoading(true);
    try {
      const isInc = activeTab === 'income';
      const endpoint = isInc ? 'income' : 'expenses';
      const method = isEditMode ? 'PUT' : 'POST';
      const url = isEditMode 
        ? `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/${endpoint}/${transactionToEdit._id}`
        : `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/${endpoint}`;

      // Format payload
      const payload: any = {
        amount: Number(data.amount),
        category: data.category,
        description: data.description,
        date: data.date,
        notes: data.notes
      };

      if (!isInc) {
        payload.paymentMethod = data.paymentMethod;
        payload.time = data.time;
        payload.tags = data.tags ? data.tags.split(',').map((t: string) => t.trim()).filter((t: string) => t !== '') : [];
        payload.location = { address: data.locationAddress };
        payload.receiptImage = receiptBase64;
        payload.recurring = data.recurring;
        payload.recurringInterval = data.recurring ? data.recurringInterval : 'none';
      }

      if (!navigator.onLine && !isEditMode) {
        queueOfflineTransaction(activeTab, payload);
        onSuccess();
        onClose();
        return;
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Operation failed');
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      alert(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const expenseCats = categories.filter(c => c.type === 'expense');
  const incomeCats = [
    { value: 'Salary', label: 'Salary' },
    { value: 'Freelance', label: 'Freelance' },
    { value: 'Bonus', label: 'Bonus' },
    { value: 'Interest', label: 'Interest' },
    { value: 'Cashback', label: 'Cashback' },
    { value: 'Investments', label: 'Investments' },
    { value: 'Other', label: 'Other' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md">
      <div className="w-full max-w-lg glassmorphism rounded-2xl border border-border shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h3 className="font-bold text-lg">
            {isEditMode ? 'Edit Transaction' : 'New Transaction'}
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-secondary rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher (only show if not edit mode) */}
        {!isEditMode && (
          <div className="flex border-b border-border p-2 bg-secondary/20">
            <button
              onClick={() => setActiveTab('expense')}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'expense' 
                  ? 'bg-card text-foreground shadow' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Expense
            </button>
            <button
              onClick={() => setActiveTab('income')}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'income' 
                  ? 'bg-card text-foreground shadow' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Income
            </button>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* Amount */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-muted-foreground">Amount ({user?.currency})</label>
            <input
              {...register('amount', { required: 'Amount is required' })}
              type="number"
              step="0.01"
              placeholder="0.00"
              className="w-full px-4 py-3 bg-background/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary font-bold text-lg"
            />
            {errors.amount && <span className="text-xs text-destructive">{errors.amount.message}</span>}
          </div>

          {/* Description */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Description</label>
              {aiClassifying && (
                <span className="text-[10px] text-primary font-medium flex items-center animate-pulse">
                  <Sparkles className="w-3 h-3 mr-1" /> AI Categorizing...
                </span>
              )}
            </div>
            <input
              {...register('description', { required: 'Description is required' })}
              type="text"
              placeholder="Starbucks Coffee, Salary payout..."
              onBlur={handleDescriptionBlur}
              className="w-full px-4 py-3 bg-background/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm"
            />
            {errors.description && <span className="text-xs text-destructive">{errors.description.message}</span>}
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-muted-foreground">Category</label>
            <select
              {...register('category', { required: 'Category is required' })}
              className="w-full px-4 py-3 bg-background/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm"
            >
              <option value="" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">Select Category</option>
              {activeTab === 'expense' ? (
                expenseCats.map(c => <option key={c._id} value={c._id} className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">{getCategoryIcon(c.name)} &nbsp; {c.name}</option>)
              ) : (
                incomeCats.map(c => <option key={c.value} value={c.value} className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">{getCategoryIcon(c.label)} &nbsp; {c.label}</option>)
              )}
            </select>
            {errors.category && <span className="text-xs text-destructive">{errors.category.message}</span>}
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-muted-foreground">Date</label>
              <input
                {...register('date', { required: 'Date is required' })}
                type="date"
                className="w-full px-4 py-2.5 bg-background/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm"
              />
            </div>
            {activeTab === 'expense' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-muted-foreground">Time</label>
                <input
                  {...register('time')}
                  type="time"
                  className="w-full px-4 py-2.5 bg-background/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm"
                />
              </div>
            )}
          </div>

          {/* Payment Method */}
          {activeTab === 'expense' && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-muted-foreground">Payment Method</label>
              <select
                {...register('paymentMethod')}
                className="w-full px-4 py-3 bg-background/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm"
              >
                {['Cash', 'Credit Card', 'Debit Card', 'Bank Transfer', 'UPI', 'PayPal', 'Other'].map(p => (
                  <option key={p} value={p} className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">{p}</option>
                ))}
              </select>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-muted-foreground">Notes</label>
            <textarea
              {...register('notes')}
              placeholder="Any extra details..."
              rows={2}
              className="w-full px-4 py-2 bg-background/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm resize-none"
            />
          </div>

          {/* Tags & Location & Receipt (only for Expense) */}
          {activeTab === 'expense' && (
            <div className="space-y-4 pt-2 border-t border-border">
              {/* Tags */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-muted-foreground">Tags (comma separated)</label>
                <input
                  {...register('tags')}
                  type="text"
                  placeholder="coffee, drinks, social"
                  className="w-full px-4 py-2.5 bg-background/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm"
                />
              </div>

              {/* Location */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-muted-foreground flex items-center">
                  <MapPin className="w-3.5 h-3.5 mr-1" /> Location
                </label>
                <input
                  {...register('locationAddress')}
                  type="text"
                  placeholder="Starbucks, 5th Avenue"
                  className="w-full px-4 py-2.5 bg-background/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm"
                />
              </div>

              {/* Recurring */}
              <div className="space-y-2">
                <label className="flex items-center text-sm font-medium cursor-pointer">
                  <input
                    {...register('recurring')}
                    type="checkbox"
                    className="w-4 h-4 text-primary bg-background/50 border-border rounded focus:ring-primary/40 mr-2 accent-primary"
                  />
                  Is this a recurring expense?
                </label>

                {isRecurring && (
                  <div className="flex items-center space-x-2">
                    <Repeat className="w-4 h-4 text-muted-foreground" />
                    <select
                      {...register('recurringInterval')}
                      className="flex-1 px-4 py-2 bg-background/50 border border-border rounded-xl focus:outline-none text-sm"
                    >
                      <option value="none" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">Choose interval</option>
                      <option value="daily" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">Daily</option>
                      <option value="weekly" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">Weekly</option>
                      <option value="monthly" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">Monthly</option>
                      <option value="yearly" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">Yearly</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Receipt Image */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-muted-foreground flex items-center">
                  <ImageIcon className="w-3.5 h-3.5 mr-1" /> Receipt Image
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="w-full text-xs text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary file:cursor-pointer hover:file:bg-primary/20"
                />
                {receiptBase64 && (
                  <div className="mt-2 relative inline-block">
                    <img src={receiptBase64} alt="Receipt Preview" className="h-20 rounded-lg object-cover border border-border" />
                    <button 
                      type="button" 
                      onClick={() => setReceiptBase64('')}
                      className="absolute -top-1.5 -right-1.5 p-1 bg-destructive text-destructive-foreground rounded-full shadow"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex space-x-4 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-secondary text-foreground font-semibold rounded-xl hover:bg-secondary/80 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/95 shadow-lg flex items-center justify-center text-sm disabled:opacity-75"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : 'Save Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
export default AddExpenseModal;
