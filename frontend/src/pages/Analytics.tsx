import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { Trash2, Calendar, Target, AlertTriangle, AlertOctagon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCategoryIcon } from '../utils/icons';
import { ConfirmModal } from '../components/ConfirmModal';

interface AnalyticsProps {
  refreshTrigger?: number;
}

export const Analytics: React.FC<AnalyticsProps> = ({ refreshTrigger }) => {
  const { token, logout, formatAmount } = useAuth();
  const [expenses, setExpenses] = useState<any[]>([]);
  const [incomes, setIncomes] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);

  // Confirmation state
  const [confirmBudgetId, setConfirmBudgetId] = useState<string | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Chart Custom Date Range
  const [startDate, setStartDate] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      amount: '',
      period: 'monthly',
      category: ''
    }
  });

  const fetchData = async () => {
    if (!token) return;
    try {
      const headers = { 'Authorization': `Bearer ${token}` };

      // Load Category list
      const catRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/categories`, { headers });
      if (catRes.status === 401) {
        logout();
        return;
      }
      const catData = await catRes.json();
      setCategories(Array.isArray(catData) ? catData : []);

      // Load Budgets
      const budRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/budgets`, { headers });
      const budData = await budRes.json();
      setBudgets(Array.isArray(budData) ? budData : []);

      // Load Expenses for date range
      const expRes = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/expenses?limit=1000&startDate=${startDate}&endDate=${endDate}`, 
        { headers }
      );
      const expData = await expRes.json();
      setExpenses(expData.expenses || []);

      // Load Income for date range
      const incRes = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/income?limit=1000&startDate=${startDate}&endDate=${endDate}`, 
        { headers }
      );
      const incData = await incRes.json();
      setIncomes(incData.incomes || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token, startDate, endDate, refreshTrigger]);

  const handleCreateBudget = async (data: any) => {
    try {
      const today = new Date();
      let start = '';
      let end = '';

      // Calculate standard start/end based on period
      if (data.period === 'daily') {
        start = today.toISOString().split('T')[0];
        end = start;
      } else if (data.period === 'weekly') {
        const diff = today.getDate() - today.getDay();
        const startOfWeek = new Date(today.setDate(diff));
        const endOfWeek = new Date(today.setDate(diff + 6));
        start = startOfWeek.toISOString().split('T')[0];
        end = endOfWeek.toISOString().split('T')[0];
      } else {
        start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
        end = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
      }

      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/budgets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: Number(data.amount),
          period: data.period,
          category: data.category || undefined,
          startDate: start,
          endDate: end
        })
      });

      if (response.ok) {
        reset({ amount: '', period: 'monthly', category: '' });
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteBudget = (id: string) => {
    setConfirmBudgetId(id);
    setIsDeleteModalOpen(true);
  };

  const executeDeleteBudget = async () => {
    if (!confirmBudgetId) return;
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/budgets/${confirmBudgetId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // CHART DATA: Income vs Expenses comparison
  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalIncome = incomes.reduce((sum, i) => sum + i.amount, 0);

  const comparisonData = [
    { name: 'Flows', Income: totalIncome, Expense: totalExpense }
  ];

  // CHART DATA: Categorized spending
  const getCategoryData = () => {
    const totals: Record<string, { val: number; color: string }> = {};
    expenses.forEach(e => {
      const name = e.category?.name || 'Uncategorized';
      const color = e.category?.color || '#9ca3af';
      if (!totals[name]) totals[name] = { val: 0, color };
      totals[name].val += e.amount;
    });

    return Object.keys(totals).map(name => ({
      name,
      value: totals[name].val,
      color: totals[name].color
    }));
  };

  const pieData = getCategoryData();

  // CHART DATA: Spending by Day
  const getDailyChartData = () => {
    const dates: Record<string, number> = {};
    expenses.forEach(e => {
      const d = new Date(e.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      dates[d] = (dates[d] || 0) + e.amount;
    });

    return Object.keys(dates).map(dateStr => ({
      date: dateStr,
      Amount: dates[dateStr]
    })).slice(-10); // last 10 days of entries
  };

  const dailyChartData = getDailyChartData();

  const renderCustomLegend = (props: any) => {
    const { payload } = props;
    return (
      <div className="flex justify-center space-x-6 text-[11px] pt-3 select-none">
        {payload.map((entry: any, index: number) => (
          <div key={`item-${index}`} className="flex items-center space-x-2">
            <div 
              className="w-3 h-3 rounded-[3px]" 
              style={{ backgroundColor: entry.color }} 
            />
            <span className="text-muted-foreground font-semibold">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Analytics & Budgets</h2>
          <p className="text-muted-foreground text-sm">Visualize allocations and govern spending thresholds.</p>
        </div>

        {/* Date Filters */}
        <div className="flex items-center space-x-2 bg-card p-2 border border-border rounded-xl shadow-premium">
          <Calendar className="w-4 h-4 text-muted-foreground ml-1" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="bg-transparent border-0 text-xs focus:ring-0 p-0 text-foreground font-semibold"
          />
          <span className="text-muted-foreground text-xs font-semibold">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="bg-transparent border-0 text-xs focus:ring-0 p-0 text-foreground font-semibold"
          />
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Spending Bar Chart */}
        <div className="p-5 rounded-2xl border border-border bg-card shadow-premium flex flex-col">
          <h4 className="font-bold text-sm mb-4">Daily Spend Trend</h4>
          <div className="h-64 flex-1">
            {dailyChartData.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-20">No spending data in the selected range.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyChartData}>
                  <XAxis dataKey="date" stroke="#888888" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888888" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(v) => formatAmount(Number(v))} />
                  <Bar dataKey="Amount" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Cash Flow Comparison (Income vs Expense) */}
        <div className="p-5 rounded-2xl border border-border bg-card shadow-premium flex flex-col">
          <h4 className="font-bold text-sm mb-4">Cash Flow Comparison</h4>
          <div className="h-64 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData}>
                <XAxis dataKey="name" stroke="#888888" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip formatter={(v) => formatAmount(Number(v))} />
                <Legend content={renderCustomLegend} />
                <Bar dataKey="Income" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Expense" fill="#EF4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category breakdown & Setting Budgets Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category breakdown cell */}
        <div className="p-5 rounded-2xl border border-border bg-card shadow-premium lg:col-span-1 flex flex-col">
          <h4 className="font-bold text-sm mb-4">Spending by Category</h4>
          <div className="h-48 flex-1 relative flex items-center justify-center">
            {pieData.length === 0 ? (
              <p className="text-xs text-muted-foreground">No data recorded.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatAmount(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="mt-4 space-y-2 max-h-36 overflow-y-auto pr-1">
            {pieData.map(c => (
              <div key={c.name} className="flex justify-between items-center text-xs">
                <span className="flex items-center">
                  <span className="w-5.5 h-5.5 rounded-md mr-2 flex items-center justify-center border text-[10px]" style={{ backgroundColor: `${c.color}15`, borderColor: `${c.color}30` }}>
                    {getCategoryIcon(c.name)}
                  </span>
                  {c.name}
                </span>
                <span className="font-bold">{formatAmount(c.value)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Budgets Tracker and Creator */}
        <div className="p-5 rounded-2xl border border-border bg-card shadow-premium lg:col-span-2 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border pb-3">
            <h4 className="font-bold text-sm mb-1 sm:mb-0">Limit Limits & Budgets</h4>
            <span className="text-xs text-muted-foreground">Create rules to guard against overspending</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Create Budget Form */}
            <form onSubmit={handleSubmit(handleCreateBudget)} className="space-y-4">
              <h5 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Set Budget Limit</h5>
              
              <div>
                <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Period</label>
                <select 
                  {...register('period')}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:ring-2 focus:ring-primary/40 focus:outline-none"
                >
                  <option value="daily" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">Daily Limit</option>
                  <option value="weekly" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">Weekly Limit</option>
                  <option value="monthly" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">Monthly Limit</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Category (Optional)</label>
                <select 
                  {...register('category')}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:ring-2 focus:ring-primary/40 focus:outline-none"
                >
                  <option value="" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">Overall (No specific category)</option>
                  {categories.filter(c => c.type === 'expense').map(c => (
                    <option key={c._id} value={c._id} className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">{getCategoryIcon(c.name)} &nbsp; {c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5">Limit Amount</label>
                <input
                  type="number"
                  placeholder="0.00"
                  {...register('amount', { required: true })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs focus:ring-2 focus:ring-primary/40 focus:outline-none font-bold"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-primary text-primary-foreground rounded-xl text-xs font-semibold hover:bg-primary/95 flex items-center justify-center space-x-1.5"
              >
                <Target className="w-4 h-4" />
                <span>Save Budget Target</span>
              </button>
            </form>

            {/* List Budgets */}
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
              <h5 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Active Limits</h5>
              {budgets.length === 0 ? (
                <p className="text-xs text-muted-foreground py-6 text-center">No budgets created yet.</p>
              ) : (
                budgets.map(b => {
                  // Spent calculation
                  const spent = expenses
                    .filter(e => {
                      const isWithin = new Date(e.date) >= new Date(b.startDate) && new Date(e.date) <= new Date(b.endDate);
                      const matchesCategory = b.category ? e.category?._id === b.category._id : true;
                      return isWithin && matchesCategory;
                    })
                    .reduce((sum, e) => sum + e.amount, 0);

                  const percent = Math.min((spent / b.amount) * 100, 100);
                  const isExceeded = spent >= b.amount;
                  const isWarn = spent >= b.amount * 0.8;

                  return (
                    <div key={b._id} className="p-3.5 border border-border bg-secondary/20 rounded-xl relative group">
                      <button
                        onClick={() => handleDeleteBudget(b._id)}
                        className="absolute top-3 right-3 text-muted-foreground hover:text-destructive opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="capitalize">{b.category ? b.category.name : 'Overall'} Limit</span>
                        <span className="text-[10px] text-muted-foreground uppercase">{b.period}</span>
                      </div>

                      <div className="flex justify-between items-center text-xs mb-2">
                        <span className="font-semibold text-muted-foreground">{formatAmount(spent)} / {formatAmount(b.amount)}</span>
                        {isExceeded ? (
                          <span className="text-[10px] text-rose-500 font-bold flex items-center"><AlertOctagon className="w-3.5 h-3.5 mr-0.5" /> Exceeded</span>
                        ) : isWarn ? (
                          <span className="text-[10px] text-amber-500 font-bold flex items-center"><AlertTriangle className="w-3.5 h-3.5 mr-0.5" /> 80% Warning</span>
                        ) : null}
                      </div>

                      <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${
                            isExceeded ? 'bg-rose-500' : isWarn ? 'bg-amber-500' : 'bg-primary'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={executeDeleteBudget}
        title="Delete Budget Limit?"
        message="This will permanently delete this category budget limit target."
        confirmText="Delete"
        cancelText="Cancel"
        isDestructive={true}
      />
    </div>
  );
};
export default Analytics;
