import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  TrendingUp, 
  Plus,
  Copy,
  Edit2,
  Trash2,
  ChevronRight,
  TrendingDown,
  Sparkles
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { getCategoryIcon } from '../utils/icons';
import { ConfirmModal } from '../components/ConfirmModal';

interface DashboardProps {
  onOpenAddExpense: () => void;
  onEditTransaction: (txn: any) => void;
  refreshTrigger?: number;
}

export const Dashboard: React.FC<DashboardProps> = ({ onOpenAddExpense, onEditTransaction, refreshTrigger }) => {
  const { token, user, logout, formatAmount } = useAuth();
  const [expenses, setExpenses] = useState<any[]>([]);
  const [incomes, setIncomes] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [aiInsights, setAiInsights] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteIsIncome, setConfirmDeleteIsIncome] = useState<boolean>(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const fetchDashboardData = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const headers = { 'Authorization': `Bearer ${token}` };

      // Fetch expenses (last 100 for calculations)
      const expRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/expenses?limit=100`, { headers });
      if (expRes.status === 401) {
        logout();
        return;
      }
      const expData = await expRes.json();
      setExpenses(expData.expenses || []);

      // Fetch incomes
      const incRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/income?limit=100`, { headers });
      const incData = await incRes.json();
      setIncomes(incData.incomes || []);
      // Fetch budgets
      const budRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/budgets`, { headers });
      const budData = await budRes.json();
      setBudgets(Array.isArray(budData) ? budData : []);



      // Fetch AI Insights
      const aiRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/ai/insights`, { headers });
      if (aiRes.ok) {
        const aiData = await aiRes.json();
        setAiInsights(aiData.insights || '');
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [token, refreshTrigger]);

  const handleDeleteExpense = (id: string, isIncome: boolean) => {
    setConfirmDeleteId(id);
    setConfirmDeleteIsIncome(isIncome);
    setIsDeleteModalOpen(true);
  };

  const executeDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      const endpoint = confirmDeleteIsIncome ? 'income' : 'expenses';
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/${endpoint}/${confirmDeleteId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchDashboardData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDuplicateExpense = async (id: string) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/expenses/${id}/duplicate`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchDashboardData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // CALCULATE KPI METRICS
  const today = new Date().toISOString().split('T')[0];
  
  const todaySpend = expenses
    .filter(e => new Date(e.date).toISOString().split('T')[0] === today)
    .reduce((sum, e) => sum + e.amount, 0);



  // Monthly Spend
  const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const monthlySpend = expenses
    .filter(e => new Date(e.date) >= startOfMonth)
    .reduce((sum, e) => sum + e.amount, 0);

  // Monthly Income
  const monthlyIncome = incomes
    .filter(i => new Date(i.date) >= startOfMonth)
    .reduce((sum, i) => sum + i.amount, 0);

  const monthlySavings = monthlyIncome - monthlySpend;

  // SPENDING TREND CHART DATA (Last 7 Days)
  const getChartData = () => {
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const label = d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' });
      
      const totalDaySpend = expenses
        .filter(e => new Date(e.date).toISOString().split('T')[0] === dateStr)
        .reduce((sum, e) => sum + e.amount, 0);
        
      data.push({ name: label, Amount: totalDaySpend });
    }
    return data;
  };

  // CATEGORY DISTRIBUTION CELL DATA
  const getCategoryData = () => {
    const catTotals: Record<string, { amount: number; color: string }> = {};
    expenses
      .filter(e => new Date(e.date) >= startOfMonth)
      .forEach(e => {
        const name = e.category?.name || 'Uncategorized';
        const color = e.category?.color || '#9ca3af';
        if (!catTotals[name]) {
          catTotals[name] = { amount: 0, color };
        }
        catTotals[name].amount += e.amount;
      });

    return Object.keys(catTotals).map(name => ({
      name,
      value: catTotals[name].amount,
      color: catTotals[name].color
    })).sort((a, b) => b.value - a.value);
  };

  const categoryData = getCategoryData();

  // MERGE EXPENSES & INCOMES FOR RECENT TRANSACTIONS
  const recentTransactions = [
    ...expenses.map(e => ({ ...e, isIncome: false })),
    ...incomes.map(i => ({ ...i, isIncome: true, category: { name: i.category, color: '#10B981', icon: 'Briefcase' } }))
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  // Calculate net portfolio balance
  const totalIncome = incomes.reduce((sum, i) => sum + i.amount, 0);
  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalBalance = totalIncome - totalExpense;

  if (loading && expenses.length === 0) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-muted animate-pulse rounded-lg" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-64 bg-muted animate-pulse rounded-2xl" />
          <div className="h-64 bg-muted animate-pulse rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-64 lg:col-span-2 bg-muted animate-pulse rounded-2xl" />
          <div className="h-64 bg-muted animate-pulse rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-6">
      {/* Greeting Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Overview</h2>
          <p className="text-muted-foreground text-sm">Welcome back, {user?.username}. Here is your financial overview.</p>
        </div>
        <button 
          onClick={onOpenAddExpense}
          className="flex items-center justify-center space-x-2 py-2.5 px-5 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-all text-sm self-start md:self-auto cursor-pointer"
        >
          <Plus className="w-4.5 h-4.5" />
          <span>New Transaction</span>
        </button>
      </div>

      {/* Hero Balance & Core metrics grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Large Total Balance Card with Sparkline */}
        <div className="lg:col-span-2 p-6 rounded-2xl border border-border bg-card shadow-premium relative overflow-hidden flex flex-col justify-between min-h-[220px]">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl" />
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">Total Balance</span>
              <span className="text-xs font-semibold px-2.5 py-1 bg-secondary rounded-lg flex items-center space-x-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Portfolio Live</span>
              </span>
            </div>
            <h3 className="text-4xl md:text-5xl font-extrabold tracking-tight mt-2 text-foreground">
              {formatAmount(totalBalance)}
            </h3>
            <div className="text-[11px] text-muted-foreground mt-2 flex items-center space-x-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
              <span>Net balance based on recorded cash flow</span>
            </div>
          </div>
          {/* Sparkline wave trend */}
          <div className="h-16 mt-4 -mx-6 -mb-6">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={getChartData()} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="rgba(255, 255, 255, 0.08)" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="rgba(255, 255, 255, 0)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <Tooltip 
                  contentStyle={{ background: 'rgba(15, 23, 42, 0.95)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '8px', fontSize: '11px' }}
                  labelStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                  formatter={(val) => [formatAmount(Number(val)), 'Spent']}
                />
                <Area type="monotone" dataKey="Amount" stroke="rgba(255, 255, 255, 0.4)" strokeWidth={1.5} fillOpacity={1} fill="url(#colorBalance)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stacked Right Column Metrics */}
        <div className="grid grid-cols-1 gap-6">
          {/* Monthly Savings Card */}
          <div className="p-6 rounded-2xl border border-border bg-card shadow-premium flex flex-col justify-between relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">Monthly Savings</span>
              {monthlySavings >= 0 ? (
                <TrendingUp className="w-4 h-4 text-emerald-500" />
              ) : (
                <TrendingDown className="w-4 h-4 text-rose-500" />
              )}
            </div>
            <div>
              <h4 className={`text-2xl font-extrabold ${monthlySavings >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {formatAmount(monthlySavings)}
              </h4>
              <p className="text-[10px] text-muted-foreground mt-1">Income - Outgo this month</p>
            </div>
          </div>

          {/* Today's Spend Card */}
          <div className="p-6 rounded-2xl border border-border bg-card shadow-premium flex flex-col justify-between relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">Today's Spend</span>
              <TrendingDown className="w-4 h-4 text-rose-500" />
            </div>
            <div>
              <h4 className="text-2xl font-extrabold text-foreground">
                {formatAmount(todaySpend)}
              </h4>
              <p className="text-[10px] text-muted-foreground mt-1">Expenses recorded today</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Charts & Breakdown Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Spending Trend Line Chart */}
        <div className="p-5 rounded-2xl border border-border bg-card shadow-premium lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="font-bold text-sm">Spending Trend</h4>
              <p className="text-xs text-muted-foreground">Daily transaction overhead for the past 7 days</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-secondary rounded-lg">Last 7 Days</span>
          </div>
          <div className="h-64 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={getChartData()} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#888888" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ background: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '8px', fontSize: '12px' }}
                  labelStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="Amount" stroke="hsl(var(--primary))" strokeWidth={2} fillOpacity={1} fill="url(#colorSpend)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category breakdown (Donut Chart) */}
        <div className="p-5 rounded-2xl border border-border bg-card shadow-premium flex flex-col">
          <h4 className="font-bold text-sm mb-1">Category Allocation</h4>
          <p className="text-xs text-muted-foreground mb-4">Distribution of expenses this month</p>
          <div className="h-44 flex-1 relative flex items-center justify-center">
            {categoryData.length === 0 ? (
              <p className="text-xs text-muted-foreground">No expenses recorded this month.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatAmount(Number(val))} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          {/* Custom Legends */}
          <div className="max-h-24 overflow-y-auto space-y-1.5 mt-2">
            {categoryData.slice(0, 3).map((cat) => (
              <div key={cat.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                  <span className="font-medium truncate max-w-[100px]">{cat.name}</span>
                </div>
                <span className="text-muted-foreground font-semibold">{formatAmount(cat.value)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Financial Coach summary insights */}
      {aiInsights && (
        <div className="p-5 rounded-2xl border border-primary/20 bg-primary/5 shadow-premium flex items-start space-x-4">
          <div className="p-2 bg-primary/10 rounded-xl text-primary mt-1">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="flex-1 text-sm text-foreground/90 leading-relaxed max-w-none prose dark:prose-invert">
            <h4 className="font-bold text-sm mb-1 flex items-center text-primary">Gemini Financial Insights</h4>
            <div className="text-xs text-muted-foreground space-y-1 whitespace-pre-line">
              {aiInsights}
            </div>
          </div>
        </div>
      )}

      {/* Budgets Progress & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Budgets Limits List */}
        <div className="p-5 rounded-2xl border border-border bg-card shadow-premium">
          <h4 className="font-bold text-sm mb-1">Budget Tracker</h4>
          <p className="text-xs text-muted-foreground mb-4">Target threshold warnings and spending levels</p>
          <div className="space-y-4">
            {budgets.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-6">No budgets configured. Go to Analytics to set limits.</p>
            ) : (
              budgets.slice(0, 3).map(b => {
                // calculate spent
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
                  <div key={b._id} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="capitalize">{b.category ? b.category.name : 'Overall'} ({b.period})</span>
                      <span>{formatAmount(spent)} / {formatAmount(b.amount)}</span>
                    </div>
                    <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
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

        {/* Recent Transactions Table */}
        <div className="p-5 rounded-2xl border border-border bg-card shadow-premium lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="font-bold text-sm">Recent Activity</h4>
              <p className="text-xs text-muted-foreground">Your 5 most recent transactions</p>
            </div>
            <Link to="/transactions" className="text-xs text-primary font-semibold hover:underline flex items-center">
              View All <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
            </Link>
          </div>

          <div className="divide-y divide-border">
            {recentTransactions.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">No recorded activity yet.</p>
            ) : (
              recentTransactions.map((txn) => (
                <div key={txn._id} className="py-3 flex items-center justify-between group">
                  <div className="flex items-center space-x-3 min-w-0">
                    <div 
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 border"
                      style={{ 
                        backgroundColor: `${txn.category?.color || '#9ca3af'}15`, 
                        borderColor: `${txn.category?.color || '#9ca3af'}30` 
                      }}
                    >
                      {getCategoryIcon(txn.category?.name || (txn.isIncome ? 'Salary' : 'Other'))}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{txn.description}</p>
                      <p className="text-xs text-muted-foreground truncate capitalize">
                        {new Date(txn.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        {txn.isIncome ? ' • Income' : ` • ${txn.paymentMethod}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <span className={`text-sm font-bold shrink-0 ${txn.isIncome ? 'text-emerald-500' : 'text-foreground'}`}>
                      {txn.isIncome ? '+' : '-'}{formatAmount(txn.amount)}
                    </span>
                    
                    {/* Action buttons visible on hover on Desktop */}
                    <div className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity flex items-center space-x-1">
                      {!txn.isIncome && (
                        <button 
                          onClick={() => handleDuplicateExpense(txn._id)}
                          className="p-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground"
                          title="Duplicate"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button 
                        onClick={() => onEditTransaction(txn)}
                        className="p-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground"
                        title="Edit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={() => handleDeleteExpense(txn._id, txn.isIncome)}
                        className="p-1.5 hover:bg-secondary rounded-lg text-destructive hover:text-destructive/80"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={executeDelete}
        title="Delete Transaction?"
        message="This action is irreversible and will permanently delete this transaction from your history."
        confirmText="Delete"
        cancelText="Cancel"
        isDestructive={true}
      />
    </div>
  );
};
export default Dashboard;
