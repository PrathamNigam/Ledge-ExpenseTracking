import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCategoryIcon } from '../utils/icons';

interface CalendarProps {
  refreshTrigger?: number;
}

export const Calendar: React.FC<CalendarProps> = ({ refreshTrigger }) => {
  const { token, formatAmount } = useAuth();
  
  // Date State
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  
  // Transactions
  const [expenses, setExpenses] = useState<any[]>([]);
  const [incomes, setIncomes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMonthData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth(); // 0-indexed
      
      const startOfMonth = new Date(year, month, 1).toISOString().split('T')[0];
      const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59, 999).toISOString().split('T')[0];

      const headers = { 'Authorization': `Bearer ${token}` };

      // Load expenses
      const expRes = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/expenses?limit=500&startDate=${startOfMonth}&endDate=${endOfMonth}`, 
        { headers }
      );
      const expData = await expRes.json();
      setExpenses(expData.expenses || []);

      // Load incomes
      const incRes = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/income?limit=500&startDate=${startOfMonth}&endDate=${endOfMonth}`, 
        { headers }
      );
      const incData = await incRes.json();
      setIncomes(incData.incomes || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonthData();
  }, [token, currentDate, refreshTrigger]);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    setSelectedDate(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    setSelectedDate(null);
  };

  // CALENDAR CALCULATION HELPERS
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayIndex = new Date(year, month, 1).getDay(); // Index of first day (Sun: 0, Mon: 1)
  const totalDays = new Date(year, month + 1, 0).getDate(); // Number of days in current month
  const prevMonthTotalDays = new Date(year, month, 0).getDate(); // Number of days in previous month

  const calendarCells = [];

  // Previous month padding cells
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const day = prevMonthTotalDays - i;
    calendarCells.push({
      day,
      date: new Date(year, month - 1, day),
      isCurrentMonth: false
    });
  }

  // Current month cells
  for (let i = 1; i <= totalDays; i++) {
    calendarCells.push({
      day: i,
      date: new Date(year, month, i),
      isCurrentMonth: true
    });
  }

  // Next month padding cells
  const remaining = 42 - calendarCells.length; // standard 6-row grid
  for (let i = 1; i <= remaining; i++) {
    calendarCells.push({
      day: i,
      date: new Date(year, month + 1, i),
      isCurrentMonth: false
    });
  }

  // Get daily spend total
  const getDailySpend = (date: Date) => {
    const checkStr = date.toISOString().split('T')[0];
    return expenses
      .filter(e => new Date(e.date).toISOString().split('T')[0] === checkStr)
      .reduce((sum, e) => sum + e.amount, 0);
  };

  // Get daily transactions
  const getDailyTransactions = (date: Date) => {
    const checkStr = date.toISOString().split('T')[0];
    const dayExpenses = expenses
      .filter(e => new Date(e.date).toISOString().split('T')[0] === checkStr)
      .map(e => ({ ...e, isIncome: false }));
    const dayIncomes = incomes
      .filter(i => new Date(i.date).toISOString().split('T')[0] === checkStr)
      .map(i => ({ ...i, isIncome: true, category: { name: i.category, color: '#10B981', icon: 'Briefcase' } }));
    
    return [...dayExpenses, ...dayIncomes];
  };

  const selectedTxns = selectedDate ? getDailyTransactions(selectedDate) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Calendar</h2>
          <p className="text-muted-foreground text-sm">Monthly calendar grid displaying daily spend overlays.</p>
        </div>

        {/* Month selector controls */}
        <div className="flex items-center space-x-2 bg-card border border-border p-2 rounded-xl shadow-premium self-start md:self-auto">
          <button onClick={handlePrevMonth} className="p-1 hover:bg-secondary rounded-lg">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-bold w-32 text-center select-none">
            {currentDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </span>
          <button onClick={handleNextMonth} className="p-1 hover:bg-secondary rounded-lg">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar Grid Container */}
        <div className="p-5 rounded-2xl border border-border bg-card shadow-premium lg:col-span-2 flex flex-col">
          {/* Days labels */}
          <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs text-muted-foreground mb-4 select-none">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="py-2">{d}</div>
            ))}
          </div>

          {/* Date cells */}
          <div className="grid grid-cols-7 gap-1.5 flex-1 select-none">
            {loading ? (
              Array.from({ length: 35 }).map((_, i) => (
                <div key={i} className="aspect-square bg-secondary/20 animate-pulse rounded-lg" />
              ))
            ) : (
              calendarCells.map((cell, idx) => {
                const dailyTotal = getDailySpend(cell.date);
                const isSelected = selectedDate && cell.date.toDateString() === selectedDate.toDateString();
                const isToday = cell.date.toDateString() === new Date().toDateString();
                
                return (
                  <button
                    key={idx}
                    onClick={() => setSelectedDate(cell.date)}
                    className={`aspect-square p-2 border flex flex-col justify-between items-start rounded-xl transition-all cursor-pointer ${
                      cell.isCurrentMonth ? 'bg-card border-border hover:bg-secondary/40' : 'bg-secondary/10 border-transparent text-muted-foreground/40 hover:bg-secondary/15'
                    } ${isSelected ? 'ring-2 ring-primary border-primary' : ''} ${
                      isToday ? 'bg-primary/5 border-primary/20' : ''
                    }`}
                  >
                    <span className={`text-xs font-bold ${isToday ? 'text-primary' : ''}`}>{cell.day}</span>
                    {dailyTotal > 0 && (
                      <span className="text-[9px] font-extrabold text-rose-500 bg-rose-500/10 px-1 py-0.5 rounded leading-none shrink-0 self-stretch text-left">
                        {formatAmount(dailyTotal)}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Transactions inspector drawer/column */}
        <div className="p-5 rounded-2xl border border-border bg-card shadow-premium flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <h4 className="font-bold text-sm flex items-center space-x-2">
                <CalendarIcon className="w-4 h-4 text-primary" />
                <span>Daily Inspect</span>
              </h4>
              {selectedDate && (
                <span className="text-xs text-muted-foreground font-semibold">
                  {selectedDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </span>
              )}
            </div>

            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
              {!selectedDate ? (
                <p className="text-xs text-muted-foreground text-center py-10 flex items-center justify-center"><Info className="w-4 h-4 mr-1" /> Select a day to inspect activity.</p>
              ) : selectedTxns.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-10">No transactions recorded for this day.</p>
              ) : (
                selectedTxns.map((txn) => (
                  <div key={txn._id} className="p-3 bg-secondary/20 rounded-xl flex items-center justify-between text-xs border border-transparent hover:border-border transition-all">
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <span className="w-6.5 h-6.5 rounded-lg flex items-center justify-center border text-[11px] shrink-0 font-bold" style={{ backgroundColor: `${txn.category?.color || '#9ca3af'}15`, borderColor: `${txn.category?.color || '#9ca3af'}30` }}>
                        {getCategoryIcon(txn.category?.name || (txn.isIncome ? 'Salary' : 'Other'))}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold truncate">{txn.description}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5 capitalize">
                          {txn.category?.name || 'Uncategorized'} • {txn.isIncome ? 'Direct Deposit' : `${txn.paymentMethod}`}
                        </p>
                      </div>
                    </div>
                    <span className={`font-bold shrink-0 ml-4 ${txn.isIncome ? 'text-emerald-500' : 'text-foreground'}`}>
                      {txn.isIncome ? '+' : '-'}{formatAmount(txn.amount)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Calendar;
