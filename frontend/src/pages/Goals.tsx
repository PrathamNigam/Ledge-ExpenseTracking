import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { 
  PiggyBank, 
  Trash2, 
  Plus, 
  CreditCard,
  History,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ConfirmModal } from '../components/ConfirmModal';

interface GoalsProps {
  refreshTrigger?: number;
}

export const Goals: React.FC<GoalsProps> = ({ refreshTrigger }) => {
  const { token, logout, formatAmount } = useAuth();
  const [goals, setGoals] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [emis, setEmis] = useState<any[]>([]);

  // Confirmation state
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  // Modal open states
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [showSubForm, setShowSubForm] = useState(false);
  const [showEMIForm, setShowEMIForm] = useState(false);
  const [selectedGoalForFunds, setSelectedGoalForFunds] = useState<string | null>(null);
  const [addFundsAmount, setAddFundsAmount] = useState('');

  // Forms
  const goalForm = useForm({ defaultValues: { name: '', targetAmount: '', targetDate: '', category: 'Savings' } });
  const subForm = useForm({ defaultValues: { name: '', amount: '', billingCycle: 'monthly', nextPaymentDate: '', provider: 'Other' } });
  const emiForm = useForm({ defaultValues: { name: '', totalAmount: '', remainingAmount: '', interestRate: '', monthlyInstallment: '', nextDueDate: '', totalMonths: '', completedMonths: '0' } });

  const fetchData = async () => {
    if (!token) return;
    try {
      const headers = { 'Authorization': `Bearer ${token}` };

      const gRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/goals`, { headers });
      if (gRes.status === 401) {
        logout();
        return;
      }
      const gData = await gRes.json();
      setGoals(Array.isArray(gData) ? gData : []);

      const sRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/subscriptions`, { headers });
      const sData = await sRes.json();
      setSubscriptions(Array.isArray(sData) ? sData : []);

      const eRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/emis`, { headers });
      const eData = await eRes.json();
      setEmis(Array.isArray(eData) ? eData : []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token, refreshTrigger]);

  // GOALS HANDLERS
  const handleCreateGoal = async (data: any) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/goals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: data.name,
          targetAmount: Number(data.targetAmount),
          targetDate: data.targetDate,
          category: data.category
        })
      });

      if (response.ok) {
        goalForm.reset();
        setShowGoalForm(false);
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddFunds = async (goal: any) => {
    if (!addFundsAmount) return;
    try {
      const newAmount = Number(goal.currentAmount) + Number(addFundsAmount);
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/goals/${goal._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ currentAmount: newAmount })
      });
      if (response.ok) {
        setAddFundsAmount('');
        setSelectedGoalForFunds(null);
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteGoal = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'Delete Savings Goal?',
      message: 'This will permanently remove this savings milestone from your records.',
      onConfirm: async () => {
        try {
          await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/goals/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
          });
          fetchData();
        } catch (err) {
          console.error(err);
        }
      }
    });
  };

  // SUBSCRIPTION HANDLERS
  const handleCreateSub = async (data: any) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/subscriptions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: data.name,
          amount: Number(data.amount),
          billingCycle: data.billingCycle,
          nextPaymentDate: data.nextPaymentDate,
          provider: data.provider
        })
      });

      if (response.ok) {
        subForm.reset();
        setShowSubForm(false);
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteSub = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'Cancel Subscription?',
      message: 'Are you sure you want to stop tracking this subscription payment?',
      onConfirm: async () => {
        try {
          await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/subscriptions/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
          });
          fetchData();
        } catch (err) {
          console.error(err);
        }
      }
    });
  };

  // EMI HANDLERS
  const handleCreateEMI = async (data: any) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/emis`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: data.name,
          totalAmount: Number(data.totalAmount),
          remainingAmount: Number(data.remainingAmount),
          interestRate: Number(data.interestRate),
          monthlyInstallment: Number(data.monthlyInstallment),
          nextDueDate: data.nextDueDate,
          totalMonths: Number(data.totalMonths),
          completedMonths: Number(data.completedMonths)
        })
      });

      if (response.ok) {
        emiForm.reset();
        setShowEMIForm(false);
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePayInstallment = async (emi: any) => {
    if (emi.remainingAmount <= 0) return;
    try {
      const payAmt = Math.min(emi.monthlyInstallment, emi.remainingAmount);
      const nextRemaining = emi.remainingAmount - payAmt;
      const nextCompleted = emi.completedMonths + 1;
      
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/emis/${emi._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          remainingAmount: nextRemaining,
          completedMonths: nextCompleted,
          nextDueDate: new Date(new Date(emi.nextDueDate).setMonth(new Date(emi.nextDueDate).getMonth() + 1))
        })
      });
      if (response.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteEMI = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'Delete EMI Record?',
      message: 'This will permanently delete this loan/mortgage tracking record.',
      onConfirm: async () => {
        try {
          await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/emis/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
          });
          fetchData();
        } catch (err) {
          console.error(err);
        }
      }
    });
  };

  return (
    <div className="space-y-8">
      {/* -------------------- 1. SAVINGS GOALS -------------------- */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold flex items-center space-x-2">
              <PiggyBank className="w-5 h-5 text-primary" />
              <span>Savings Goals</span>
            </h3>
            <p className="text-xs text-muted-foreground">Fund milestones like laptops, vacations, and emergency buckets.</p>
          </div>
          <button 
            onClick={() => setShowGoalForm(!showGoalForm)}
            className="flex items-center space-x-1 py-1.5 px-3 bg-primary/10 text-primary hover:bg-primary/20 rounded-xl text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Create Goal</span>
          </button>
        </div>

        {/* Goal Creator Inline Form */}
        {showGoalForm && (
          <form onSubmit={goalForm.handleSubmit(handleCreateGoal)} className="p-4 bg-card border border-border rounded-xl shadow-premium grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1.5">Goal Name</label>
              <input type="text" placeholder="Buy Laptop..." {...goalForm.register('name', { required: true })} className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1.5">Target Amount</label>
              <input type="number" placeholder="1200" {...goalForm.register('targetAmount', { required: true })} className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1.5">Target Date</label>
              <input type="date" {...goalForm.register('targetDate', { required: true })} className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs" />
            </div>
            <button type="submit" className="py-2 px-4 bg-primary text-primary-foreground font-semibold rounded-lg text-xs hover:bg-primary/95">Save Goal</button>
          </form>
        )}

        {/* Goals Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {goals.length === 0 ? (
            <div className="col-span-3 p-8 border border-dashed border-border rounded-2xl bg-card/10 text-center space-y-3">
              <p className="text-sm font-semibold text-foreground">No savings goals created yet</p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">Track milestones like buying a laptop, planning a vacation, or setting aside emergency funds by building your savings pool.</p>
              <button 
                onClick={() => setShowGoalForm(true)}
                className="py-1.5 px-4 bg-primary text-primary-foreground font-semibold rounded-lg text-xs hover:bg-primary/90 transition-all cursor-pointer"
              >
                Create Your First Goal
              </button>
            </div>
          ) : (
            goals.map(goal => {
              const percent = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
              const daysLeft = Math.ceil((new Date(goal.targetDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
              
              return (
                <div key={goal._id} className="p-5 border border-border bg-card rounded-2xl shadow-premium relative group flex flex-col justify-between">
                  <button onClick={() => handleDeleteGoal(goal._id)} className="absolute top-4 right-4 text-muted-foreground hover:text-destructive opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-primary uppercase tracking-wider">{goal.category}</span>
                    <h4 className="font-extrabold text-base">{goal.name}</h4>
                    
                    <div className="flex justify-between items-center text-xs font-semibold py-1">
                      <span className="text-muted-foreground">{formatAmount(goal.currentAmount)} / {formatAmount(goal.targetAmount)}</span>
                      <span>{percent.toFixed(0)}%</span>
                    </div>

                    {/* Progress slider */}
                    <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden mb-3">
                      <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${percent}%` }} />
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground font-bold">
                      {daysLeft > 0 ? `${daysLeft} days remaining` : 'Goal completed/reached!'}
                    </span>
                    
                    {selectedGoalForFunds === goal._id ? (
                      <div className="flex items-center space-x-1.5">
                        <input 
                          type="number" 
                          placeholder="Amt" 
                          value={addFundsAmount}
                          onChange={(e) => setAddFundsAmount(e.target.value)}
                          className="w-16 px-2 py-1 bg-background border border-border rounded-lg text-xs"
                        />
                        <button onClick={() => handleAddFunds(goal)} className="px-2 py-1 bg-primary text-primary-foreground text-xs rounded-lg">Add</button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => setSelectedGoalForFunds(goal._id)} 
                        className="text-[10px] text-primary hover:underline font-bold"
                      >
                        + Add Funds
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* -------------------- 2. SUBSCRIPTION TRACKER -------------------- */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold flex items-center space-x-2">
              <CreditCard className="w-5 h-5 text-primary" />
              <span>Subscriptions</span>
            </h3>
            <p className="text-xs text-muted-foreground">Manage ongoing software fees (Netflix, ChatGPT, Claude).</p>
          </div>
          <button 
            onClick={() => setShowSubForm(!showSubForm)}
            className="flex items-center space-x-1 py-1.5 px-3 bg-primary/10 text-primary hover:bg-primary/20 rounded-xl text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Add Subscription</span>
          </button>
        </div>

        {showSubForm && (
          <form onSubmit={subForm.handleSubmit(handleCreateSub)} className="p-4 bg-card border border-border rounded-xl shadow-premium grid grid-cols-1 sm:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1.5">Service Name</label>
              <input type="text" placeholder="ChatGPT Plus..." {...subForm.register('name', { required: true })} className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1.5">Monthly Cost</label>
              <input type="number" placeholder="20" {...subForm.register('amount', { required: true })} className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1.5">Cycle</label>
              <select {...subForm.register('billingCycle')} className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs">
                <option value="monthly" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">Monthly</option>
                <option value="yearly" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">Yearly</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1.5">Next Renewal</label>
              <input type="date" {...subForm.register('nextPaymentDate', { required: true })} className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs" />
            </div>
            <button type="submit" className="py-2 px-4 bg-primary text-primary-foreground font-semibold rounded-lg text-xs hover:bg-primary/95">Save Sub</button>
          </form>
        )}

        {/* Subscriptions table */}
        <div className="bg-card border border-border rounded-2xl shadow-premium overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-secondary/30 text-xs font-semibold text-muted-foreground border-b border-border">
                <th className="p-4">Subscription</th>
                <th className="p-4">Billing Cycle</th>
                <th className="p-4">Next Renewal</th>
                <th className="p-4 text-right">Cost</th>
                <th className="p-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {subscriptions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center space-y-3">
                    <p className="text-sm font-semibold text-foreground">No active subscriptions tracking</p>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto">Monitor recurring SaaS bills like Netflix, YouTube Premium, or Claude to stay on top of automatic renewals.</p>
                    <button 
                      onClick={() => setShowSubForm(true)}
                      className="py-1.5 px-4 bg-primary text-primary-foreground font-semibold rounded-lg text-xs hover:bg-primary/90 transition-all cursor-pointer inline-block"
                    >
                      Add Your First Subscription
                    </button>
                  </td>
                </tr>
              ) : (
                subscriptions.map(sub => (
                  <tr key={sub._id} className="hover:bg-secondary/10">
                    <td className="p-4 font-bold">{sub.name}</td>
                    <td className="p-4 capitalize text-xs text-muted-foreground">{sub.billingCycle}</td>
                    <td className="p-4 text-xs text-muted-foreground">
                      {new Date(sub.nextPaymentDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td className="p-4 text-right font-bold">{formatAmount(sub.amount)}</td>
                    <td className="p-4 text-center">
                      <button onClick={() => handleDeleteSub(sub._id)} className="p-1 hover:bg-secondary rounded text-destructive">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* -------------------- 3. EMI TRACKER -------------------- */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold flex items-center space-x-2">
              <History className="w-5 h-5 text-primary" />
              <span>Loans & EMIs</span>
            </h3>
            <p className="text-xs text-muted-foreground">Govern long-term liabilities, car payments, or student debts.</p>
          </div>
          <button 
            onClick={() => setShowEMIForm(!showEMIForm)}
            className="flex items-center space-x-1 py-1.5 px-3 bg-primary/10 text-primary hover:bg-primary/20 rounded-xl text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Add EMI</span>
          </button>
        </div>

        {showEMIForm && (
          <form onSubmit={emiForm.handleSubmit(handleCreateEMI)} className="p-4 bg-card border border-border rounded-xl shadow-premium grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1.5">Loan Title</label>
              <input type="text" placeholder="Car Loan..." {...emiForm.register('name', { required: true })} className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1.5">Total Principal</label>
              <input type="number" placeholder="25000" {...emiForm.register('totalAmount', { required: true })} className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1.5">Outstanding Balance</label>
              <input type="number" placeholder="18000" {...emiForm.register('remainingAmount', { required: true })} className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1.5">Interest %</label>
              <input type="number" step="0.1" placeholder="4.5" {...emiForm.register('interestRate', { required: true })} className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1.5">Monthly Payment</label>
              <input type="number" placeholder="350" {...emiForm.register('monthlyInstallment', { required: true })} className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1.5">Installment Term (mo)</label>
              <input type="number" placeholder="60" {...emiForm.register('totalMonths', { required: true })} className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1.5">Next Due Date</label>
              <input type="date" {...emiForm.register('nextDueDate', { required: true })} className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs" />
            </div>
            <button type="submit" className="py-2 px-4 bg-primary text-primary-foreground font-semibold rounded-lg text-xs hover:bg-primary/95">Save EMI</button>
          </form>
        )}

        {/* EMI Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {emis.length === 0 ? (
            <div className="col-span-2 p-8 border border-dashed border-border rounded-2xl bg-card/10 text-center space-y-3">
              <p className="text-sm font-semibold text-foreground">No active EMI debts configured</p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">Govern long-term liabilities, interest principal amortization rates, and track payment term status for loans or mortgages.</p>
              <button 
                onClick={() => setShowEMIForm(true)}
                className="py-1.5 px-4 bg-primary text-primary-foreground font-semibold rounded-lg text-xs hover:bg-primary/90 transition-all cursor-pointer"
              >
                Configure First EMI
              </button>
            </div>
          ) : (
            emis.map(emi => {
              const paidPercent = Math.min(((emi.totalAmount - emi.remainingAmount) / emi.totalAmount) * 100, 100);
              
              return (
                <div key={emi._id} className="p-5 border border-border bg-card rounded-2xl shadow-premium relative group flex flex-col justify-between space-y-4">
                  <button onClick={() => handleDeleteEMI(emi._id)} className="absolute top-4 right-4 text-muted-foreground hover:text-destructive opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <div className="space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-extrabold text-base leading-none mb-1.5">{emi.name}</h4>
                        <span className="text-[10px] font-semibold text-muted-foreground">Interest Rate: {emi.interestRate}% APR</span>
                      </div>
                      <span className="text-xs font-bold text-primary">{formatAmount(emi.monthlyInstallment)} / mo</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 py-2 border-y border-border/60 text-xs">
                      <div>
                        <p className="text-muted-foreground text-[10px] font-semibold uppercase">Remaining Balance</p>
                        <p className="font-bold text-sm">{formatAmount(emi.remainingAmount)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-muted-foreground text-[10px] font-semibold uppercase">Total Loan</p>
                        <p className="font-bold text-sm">{formatAmount(emi.totalAmount)}</p>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-semibold text-muted-foreground">
                        <span>Paid Term: {emi.completedMonths} months</span>
                        <span>{paidPercent.toFixed(0)}% paid</span>
                      </div>
                      <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${paidPercent}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-[10px] text-muted-foreground font-bold flex items-center">
                      <AlertCircle className="w-3.5 h-3.5 text-primary mr-1 shrink-0" />
                      Next due: {new Date(emi.nextDueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </span>
                    
                    {emi.remainingAmount > 0 && (
                      <button 
                        onClick={() => handlePayInstallment(emi)} 
                        className="py-1 px-3 bg-secondary text-foreground hover:bg-secondary/80 text-[10px] font-bold rounded-lg border border-border transition-colors"
                      >
                        Record Installment
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      <ConfirmModal
        isOpen={confirmConfig.isOpen}
        onClose={() => setConfirmConfig(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmConfig.onConfirm}
        title={confirmConfig.title}
        message={confirmConfig.message}
        confirmText="Delete"
        cancelText="Cancel"
        isDestructive={true}
      />
    </div>
  );
};
export default Goals;
