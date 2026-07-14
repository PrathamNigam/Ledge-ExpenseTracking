import React, { useState, useEffect } from 'react';
import { 
  Search, 
  SlidersHorizontal, 
  ArrowUpDown, 
  Copy, 
  Edit2, 
  Trash2,
  ChevronLeft,
  ChevronRight,
  X,
  FileSpreadsheet,
  FileText
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCategoryIcon } from '../utils/icons';
import { ConfirmModal } from '../components/ConfirmModal';

interface TransactionsProps {
  onEditTransaction: (txn: any) => void;
  refreshTrigger: number;
}

export const Transactions: React.FC<TransactionsProps> = ({ onEditTransaction, refreshTrigger }) => {
  const { user, token, logout, formatAmount } = useAuth();
  
  // Data State
  const [transactions, setTransactions] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Pagination & Sort State
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortField, setSortField] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');

  // Filters State
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [selectedType, setSelectedType] = useState<'all' | 'expense' | 'income'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [amountMin, setAmountMin] = useState('');
  const [amountMax, setAmountMax] = useState('');
  
  // UI Panels
  const [showFiltersDrawer, setShowFiltersDrawer] = useState(false);

  // Confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteIsIncome, setConfirmDeleteIsIncome] = useState<boolean>(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Quick Preset Filters
  const applyPresetDate = (preset: string) => {
    const today = new Date();
    let start = '';
    let end = today.toISOString().split('T')[0];

    switch(preset) {
      case 'today':
        start = end;
        break;
      case 'yesterday':
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        start = yesterday.toISOString().split('T')[0];
        end = start;
        break;
      case 'week':
        const startOfWeek = new Date();
        startOfWeek.setDate(startOfWeek.getDate() - today.getDay());
        start = startOfWeek.toISOString().split('T')[0];
        break;
      case 'month':
        start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
        break;
      case 'year':
        start = new Date(today.getFullYear(), 0, 1).toISOString().split('T')[0];
        break;
      default:
        start = '';
        end = '';
    }
    setStartDate(start);
    setEndDate(end);
  };

  const fetchCategories = async () => {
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

  const fetchTransactions = async () => {
    if (!token) return;
    setLoading(true);
    try {
      // Build query string
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', '10');
      params.append('sort', `${sortField}:${sortOrder}`);

      if (search) params.append('search', search);
      if (selectedCategory) params.append('category', selectedCategory);
      if (selectedPaymentMethod) params.append('paymentMethod', selectedPaymentMethod);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (amountMin) params.append('amountMin', amountMin);
      if (amountMax) params.append('amountMax', amountMax);

      const headers = { 'Authorization': `Bearer ${token}` };

      if (selectedType === 'all' || selectedType === 'expense') {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/expenses?${params.toString()}`, { headers });
        const data = await response.json();
        
        let exps = (data.expenses || []).map((e: any) => ({ ...e, isIncome: false }));
        
        if (selectedType === 'expense') {
          setTransactions(exps);
          setPages(data.pages || 1);
          setTotal(data.total || 0);
          setLoading(false);
          return;
        }

        // Fetch income as well for merged list
        const incParams = new URLSearchParams(params);
        incParams.set('limit', '100'); // get larger subset of incomes
        const incResponse = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/income?${incParams.toString()}`, { headers });
        const incData = await incResponse.json();
        const incs = (incData.incomes || []).map((i: any) => ({ ...i, isIncome: true, category: { name: i.category, color: '#10B981', icon: 'Briefcase' } }));

        // Merge and sort manually
        const merged = [...exps, ...incs];
        const multiplier = sortOrder === 'desc' ? -1 : 1;
        
        merged.sort((a, b) => {
          if (sortField === 'amount') {
            return (a.amount - b.amount) * multiplier;
          }
          if (sortField === 'description') {
            return a.description.localeCompare(b.description) * multiplier;
          }
          return (new Date(a.date).getTime() - new Date(b.date).getTime()) * multiplier;
        });

        // Slice for local page mock
        const pageSize = 10;
        const offset = (page - 1) * pageSize;
        setTransactions(merged.slice(offset, offset + pageSize));
        setPages(Math.ceil(merged.length / pageSize) || 1);
        setTotal(merged.length);
      } else if (selectedType === 'income') {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/income?${params.toString()}`, { headers });
        const data = await response.json();
        const incs = (data.incomes || []).map((i: any) => ({ ...i, isIncome: true, category: { name: i.category, color: '#10B981', icon: 'Briefcase' } }));
        setTransactions(incs);
        setPages(data.pages || 1);
        setTotal(data.total || 0);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [token]);

  useEffect(() => {
    fetchTransactions();
  }, [token, page, sortField, sortOrder, selectedCategory, selectedPaymentMethod, selectedType, startDate, endDate, amountMin, amountMax, refreshTrigger]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1); // reset to first page on search
  };

  const handleSortToggle = (field: string) => {
    if (sortField === field) {
      setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
    setPage(1);
  };

  const handleDelete = (id: string, isIncome: boolean) => {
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
        fetchTransactions();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/expenses/${id}/duplicate`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchTransactions();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCSVExport = () => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    
    // Redirect browser to file download endpoint
    window.open(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/reports/export?token=${token}&${params.toString()}`);
  };

  const handlePDFPrint = () => {
    const logoUrl = `${window.location.origin}/favicon.png`;
    // 1. Calculate totals
    const totalExpenses = transactions
      .filter(t => !t.isIncome)
      .reduce((sum, t) => sum + t.amount, 0);

    const totalIncome = transactions
      .filter(t => t.isIncome)
      .reduce((sum, t) => sum + t.amount, 0);

    const netDifference = totalIncome - totalExpenses;

    // 2. Format dates & times
    const now = new Date();
    const formattedDate = now.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
    const formattedTime = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    // 3. Build transactions rows
    const rowsHtml = transactions.map(txn => {
      const txnDate = new Date(txn.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
      
      const categoryColor = txn.category?.color || '#9ca3af';
      const categoryBg = `${categoryColor}15`; // ~8% opacity
      const isIncome = txn.isIncome;
      const amountPrefix = isIncome ? '+' : '-';
      const amountClass = isIncome ? 'amount-income' : 'amount-expense';
      
      return `
        <tr>
          <td style="font-weight: bold; color: #111827;">${txn.description}</td>
          <td style="color: #4b5563;">${txnDate}</td>
          <td>
            <span class="category-badge" style="background-color: ${categoryBg}; color: ${categoryColor}; border: 1px solid ${categoryColor}25;">
              ${txn.category?.name || 'Uncategorized'}
            </span>
          </td>
          <td style="color: #4b5563; text-transform: capitalize;">${txn.isIncome ? 'Direct Deposit' : (txn.paymentMethod || 'Cash')}</td>
          <td class="${amountClass}" style="text-align: right; font-weight: bold;">
            ${amountPrefix}${formatAmount(txn.amount)}
          </td>
        </tr>
      `;
    }).join('');

    // 4. Generate AI style final statement
    const username = user?.username || 'Alex';
    const finalStatement = netDifference < 0
      ? `After accounting for all recent transactions, your net balance stands at -${formatAmount(Math.abs(netDifference))}. This negative balance reflects a period worth reviewing closely.`
      : `After accounting for all recent transactions, your net balance stands at +${formatAmount(netDifference)}. This positive balance reflects strong financial health and disciplined budgeting.`;

    // 5. Generate full HTML document
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Ledge Financial Report</title>
          <style>
            @page {
              size: A4;
              margin: 0.8cm 1cm;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
              color: #374151;
              line-height: 1.5;
              margin: 0;
              padding: 0;
              font-size: 13px;
              background-color: #ffffff;
            }
            .page-container {
              padding: 10px;
            }
            .rule-header {
              border-top: 1px solid #e5e7eb;
              margin-bottom: 20px;
              text-align: center;
              padding-top: 5px;
            }
            .rule-header-text {
              font-size: 9px;
              letter-spacing: 0.3em;
              color: #9ca3af;
              text-transform: uppercase;
            }
            .header-layout {
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 25px;
            }
            .logo-block {
              display: flex;
              align-items: center;
              gap: 10px;
            }
            .logo-icon {
              width: 32px;
              height: 32px;
              background-color: #0f172a;
              color: #ffffff;
              display: flex;
              align-items: center;
              justify-content: center;
              font-weight: bold;
              font-size: 16px;
              border-radius: 8px;
            }
            .logo-text {
              font-size: 24px;
              font-weight: 800;
              color: #0f172a;
              letter-spacing: -0.02em;
            }
            .header-date {
              font-size: 11px;
              color: #6b7280;
            }
            .greeting-panel {
              background-color: #f9fafb;
              border-radius: 12px;
              padding: 16px 20px;
              margin-bottom: 30px;
              border: 1px solid #f3f4f6;
            }
            .greeting-title {
              font-size: 15px;
              font-weight: bold;
              color: #111827;
              margin: 0 0 4px 0;
            }
            .greeting-body {
              font-size: 12px;
              color: #6b7280;
              margin: 0;
              line-height: 1.4;
            }
            .section-title {
              font-size: 14px;
              font-weight: bold;
              color: #111827;
              margin: 0 0 12px 0;
            }
            table {
              width: 100%;
              border-collapse: separate;
              border-spacing: 0;
              border: 1px solid #e5e7eb;
              border-radius: 10px;
              overflow: hidden;
              margin-bottom: 25px;
            }
            th {
              background-color: #f9fafb;
              color: #6b7280;
              font-size: 9px;
              font-weight: bold;
              letter-spacing: 0.05em;
              text-transform: uppercase;
              padding: 10px 14px;
              border-bottom: 1px solid #e5e7eb;
              text-align: left;
            }
            td {
              padding: 12px 14px;
              border-bottom: 1px solid #f3f4f6;
              font-size: 11px;
              vertical-align: middle;
            }
            tr:last-child td {
              border-bottom: none;
            }
            .category-badge {
              display: inline-flex;
              align-items: center;
              font-size: 9px;
              font-weight: bold;
              padding: 2px 8px;
              border-radius: 6px;
              text-transform: capitalize;
            }
            .amount-expense {
              color: #e11d48;
            }
            .amount-income {
              color: #10b981;
            }
            .summary-table-wrapper {
              display: flex;
              justify-content: flex-end;
              margin-bottom: 30px;
            }
            .summary-table {
              width: 250px;
              border-collapse: collapse;
              border: 1px solid #e5e7eb;
              border-radius: 8px;
              overflow: hidden;
            }
            .summary-table td {
              padding: 10px 14px;
              font-size: 11px;
              border-bottom: 1px solid #e5e7eb;
            }
            .summary-table tr:last-child td {
              border-bottom: none;
            }
            .summary-label {
              color: #4b5563;
            }
            .summary-value {
              font-weight: bold;
              text-align: right;
            }
            .final-statement-section {
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #f3f4f6;
            }
            .final-statement-title {
              font-size: 12px;
              font-weight: bold;
              color: #111827;
              margin: 0 0 6px 0;
            }
            .final-statement-body {
              font-size: 11px;
              color: #4b5563;
              margin: 0;
              line-height: 1.5;
            }
            .footer-rule {
              border-top: 1px solid #e5e7eb;
              margin-top: 50px;
              padding-top: 8px;
              display: flex;
              justify-content: space-between;
              font-size: 9px;
              color: #9ca3af;
              letter-spacing: 0.1em;
              text-transform: uppercase;
            }
          </style>
        </head>
        <body>
          <div class="page-container">
            <div class="rule-header">
              <div class="rule-header-text">L E D G E</div>
            </div>
            
            <div class="header-layout">
              <div class="logo-block">
                <img src="${logoUrl}" alt="Ledge Logo" style="height: 32px; width: auto; object-fit: contain;">
                <div class="logo-text">Ledge</div>
              </div>
              <div class="header-date">
                ${formattedDate} &middot; ${formattedTime}
              </div>
            </div>

            <div class="greeting-panel">
              <h3 class="greeting-title">Hi ${username} &middot; Welcome back to Ledge</h3>
              <p class="greeting-body">
                Here's an overview of your recent transactions &mdash; expenses and income, so you can track your financial activity clearly and with confidence.
              </p>
            </div>

            <h3 class="section-title">Recent Transactions</h3>
            <table>
              <thead>
                <tr>
                  <th style="width: 30%">Description</th>
                  <th style="width: 15%">Date</th>
                  <th style="width: 20%">Category</th>
                  <th style="width: 15%">Payment</th>
                  <th style="width: 20%; text-align: right;">Amount</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
            </table>

            <div class="summary-table-wrapper">
              <table class="summary-table">
                <tbody>
                  <tr>
                    <td class="summary-label">Total Expenses</td>
                    <td class="summary-value amount-expense">-${formatAmount(totalExpenses)}</td>
                  </tr>
                  <tr>
                    <td class="summary-label">Total Income</td>
                    <td class="summary-value amount-income">+${formatAmount(totalIncome)}</td>
                  </tr>
                  <tr>
                    <td class="summary-label" style="font-weight: bold; color: #111827;">Net Difference</td>
                    <td class="summary-value" style="font-weight: bold; color: #111827;">
                      ${netDifference < 0 ? '-' : '+'}${formatAmount(Math.abs(netDifference))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="final-statement-section">
              <h4 class="final-statement-title">Final Statement</h4>
              <p class="final-statement-body">
                ${finalStatement}
              </p>
            </div>

            <div class="footer-rule">
              <div>L E D G E</div>
              <div>Page 1 of 1</div>
            </div>
          </div>
        </body>
      </html>
    `;

    // 6. Create hidden iframe and write report to print
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    
    iframe.contentWindow?.document.open();
    iframe.contentWindow?.document.write(htmlContent);
    iframe.contentWindow?.document.close();
    
    // Wait for frames/fonts to settle, then open system print panel
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      document.body.removeChild(iframe);
    }, 500);
  };

  const clearFilters = () => {
    setSelectedCategory('');
    setSelectedPaymentMethod('');
    setStartDate('');
    setEndDate('');
    setAmountMin('');
    setAmountMax('');
    setSearch('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Ledger</h2>
          <p className="text-muted-foreground text-sm">Full transaction audit trail, searches, and exports.</p>
        </div>
        
        {/* Exports Buttons */}
        <div className="flex items-center space-x-2">
          <button 
            onClick={handleCSVExport}
            className="flex items-center space-x-1.5 px-4 py-2 bg-secondary text-foreground hover:bg-secondary/80 rounded-xl text-xs font-semibold border border-border transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button 
            onClick={handlePDFPrint}
            className="flex items-center space-x-1.5 px-4 py-2 bg-secondary text-foreground hover:bg-secondary/80 rounded-xl text-xs font-semibold border border-border transition-colors print:hidden"
          >
            <FileText className="w-4 h-4" />
            <span>Print PDF</span>
          </button>
        </div>
      </div>

      {/* Main Ledger Control Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-card p-4 border border-border rounded-2xl shadow-premium print:hidden">
        {/* Search Bar */}
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
          <input
            type="text"
            placeholder="Search transactions..."
            value={search}
            onChange={handleSearchChange}
            className="w-full pl-9 pr-4 py-2 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 text-xs"
          />
        </div>

        {/* Type Switcher & Filter Buttons */}
        <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
          <div className="flex bg-secondary/50 rounded-xl p-0.5 text-xs font-semibold">
            {(['all', 'expense', 'income'] as const).map(t => (
              <button
                key={t}
                onClick={() => {
                  setSelectedType(t);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg capitalize transition-all ${
                  selectedType === t 
                    ? 'bg-card text-foreground shadow' 
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <button 
            onClick={() => setShowFiltersDrawer(true)}
            className="flex items-center space-x-1.5 px-3 py-2 bg-secondary text-foreground hover:bg-secondary/80 rounded-xl text-xs font-semibold border border-border"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>
        </div>
      </div>

      {/* Filters Summary Tags */}
      {(selectedCategory || selectedPaymentMethod || startDate || endDate || amountMin || amountMax || search) && (
        <div className="flex flex-wrap items-center gap-2 p-2 bg-secondary/20 rounded-xl print:hidden">
          <span className="text-xs text-muted-foreground font-semibold px-2">Active filters:</span>
          {search && <span className="bg-primary/10 text-primary text-[10px] px-2.5 py-1 rounded-full font-semibold">Search: {search}</span>}
          {selectedCategory && <span className="bg-primary/10 text-primary text-[10px] px-2.5 py-1 rounded-full font-semibold">Cat ID: {selectedCategory}</span>}
          {selectedPaymentMethod && <span className="bg-primary/10 text-primary text-[10px] px-2.5 py-1 rounded-full font-semibold">Pay: {selectedPaymentMethod}</span>}
          {(startDate || endDate) && <span className="bg-primary/10 text-primary text-[10px] px-2.5 py-1 rounded-full font-semibold">Date: {startDate || '*'} to {endDate || '*'}</span>}
          {(amountMin || amountMax) && <span className="bg-primary/10 text-primary text-[10px] px-2.5 py-1 rounded-full font-semibold">Amount: {amountMin || '0'} - {amountMax || '*'}</span>}
          <button onClick={clearFilters} className="text-xs text-destructive hover:underline font-semibold ml-auto px-2">Clear All</button>
        </div>
      )}

      {/* Transaction Ledger Table */}
      <div className="bg-card border border-border rounded-2xl shadow-premium overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-secondary/30 text-xs font-semibold text-muted-foreground border-b border-border select-none">
                <th className="p-4 cursor-pointer hover:bg-secondary/50" onClick={() => handleSortToggle('description')}>
                  <div className="flex items-center space-x-1">
                    <span>Description</span>
                    <ArrowUpDown className="w-3 h-3 text-muted-foreground/60" />
                  </div>
                </th>
                <th className="p-4 cursor-pointer hover:bg-secondary/50" onClick={() => handleSortToggle('date')}>
                  <div className="flex items-center space-x-1">
                    <span>Date</span>
                    <ArrowUpDown className="w-3 h-3 text-muted-foreground/60" />
                  </div>
                </th>
                <th className="p-4">Category</th>
                <th className="p-4">Payment</th>
                <th className="p-4 cursor-pointer hover:bg-secondary/50" onClick={() => handleSortToggle('amount')}>
                  <div className="flex items-center space-x-1 justify-end">
                    <span>Amount</span>
                    <ArrowUpDown className="w-3 h-3 text-muted-foreground/60" />
                  </div>
                </th>
                <th className="p-4 text-center print:hidden">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {loading ? (
                [1,2,3,4,5].map(n => (
                  <tr key={n} className="animate-pulse">
                    <td className="p-4"><div className="h-4 bg-secondary rounded w-2/3" /></td>
                    <td className="p-4"><div className="h-4 bg-secondary rounded w-1/3" /></td>
                    <td className="p-4"><div className="h-4 bg-secondary rounded w-1/2" /></td>
                    <td className="p-4"><div className="h-4 bg-secondary rounded w-1/4" /></td>
                    <td className="p-4 text-right"><div className="h-4 bg-secondary rounded w-1/3 ml-auto" /></td>
                    <td className="p-4"><div className="h-4 bg-secondary rounded w-12 mx-auto" /></td>
                  </tr>
                ))
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground text-xs">
                    No transactions found matching the specified parameters.
                  </td>
                </tr>
              ) : (
                transactions.map((txn) => (
                  <tr key={txn._id} className="hover:bg-secondary/10 group transition-colors">
                    <td className="p-4 font-semibold">{txn.description}</td>
                    <td className="p-4 text-muted-foreground text-xs">
                      {new Date(txn.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                      {txn.time && ` • ${txn.time}`}
                    </td>
                    <td className="p-4">
                      <span 
                        className="inline-flex items-center space-x-1.5 px-2.5 py-1 text-[10px] font-bold rounded-lg border"
                        style={{ 
                          backgroundColor: `${txn.category?.color || '#9ca3af'}15`, 
                          borderColor: `${txn.category?.color || '#9ca3af'}30`,
                          color: txn.category?.color || '#9ca3af'
                        }}
                      >
                        <span>{getCategoryIcon(txn.category?.name || (txn.isIncome ? 'Salary' : 'Other'))}</span>
                        <span>{txn.category?.name || 'Uncategorized'}</span>
                      </span>
                    </td>
                    <td className="p-4 text-xs text-muted-foreground capitalize">{txn.isIncome ? 'Direct Deposit' : txn.paymentMethod}</td>
                    <td className={`p-4 text-right font-bold ${txn.isIncome ? 'text-emerald-500' : 'text-foreground'}`}>
                      {txn.isIncome ? '+' : '-'}{formatAmount(txn.amount)}
                    </td>
                    <td className="p-4 text-center print:hidden">
                      <div className="flex items-center justify-center space-x-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                        {!txn.isIncome && (
                          <button 
                            onClick={() => handleDuplicate(txn._id)} 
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
                          onClick={() => handleDelete(txn._id, txn.isIncome)}
                          className="p-1.5 hover:bg-secondary rounded-lg text-destructive hover:text-destructive/80"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 border-t border-border flex items-center justify-between bg-secondary/10 text-xs font-semibold print:hidden">
          <span className="text-muted-foreground">Showing {total > 0 ? (page - 1) * 10 + 1 : 0} - {Math.min(page * 10, total)} of {total} records</span>
          <div className="flex items-center space-x-2">
            <button 
              disabled={page === 1}
              onClick={() => setPage(p => Math.max(p - 1, 1))}
              className="p-2 hover:bg-secondary rounded-lg border border-border disabled:opacity-55"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-muted-foreground">Page {page} of {pages}</span>
            <button 
              disabled={page === pages}
              onClick={() => setPage(p => Math.min(p + 1, pages))}
              className="p-2 hover:bg-secondary rounded-lg border border-border disabled:opacity-55"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* FILTER DRAWER SLIDE OUT */}
      {showFiltersDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-background/50 backdrop-blur-sm print:hidden">
          <div className="w-full max-w-sm bg-card border-l border-border h-screen flex flex-col p-6 shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-4 mb-4">
              <h3 className="font-bold text-base flex items-center space-x-2">
                <SlidersHorizontal className="w-4 h-4 text-primary" />
                <span>Filter Transactions</span>
              </h3>
              <button onClick={() => setShowFiltersDrawer(false)} className="p-1 hover:bg-secondary rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5">
              {/* Date Presets */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-muted-foreground">Date Presets</label>
                <div className="grid grid-cols-3 gap-2">
                  {['today', 'yesterday', 'week', 'month', 'year'].map(p => (
                    <button
                      key={p}
                      onClick={() => applyPresetDate(p)}
                      className="py-1.5 px-3 bg-secondary text-foreground hover:bg-secondary/80 rounded-lg text-xs font-medium capitalize"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date Range Inputs */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-muted-foreground">Custom Date Range</label>
                <div className="space-y-2">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl focus:outline-none text-xs"
                    placeholder="Start date"
                  />
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl focus:outline-none text-xs"
                    placeholder="End date"
                  />
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-muted-foreground">Category</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2.5 bg-background border border-border rounded-xl focus:outline-none text-xs"
                >
                  <option value="" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">All Categories</option>
                  {categories.map(c => (
                    <option key={c._id} value={c._id} className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">{c.name}</option>
                  ))}
                </select>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-muted-foreground">Payment Method</label>
                <select
                  value={selectedPaymentMethod}
                  onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2.5 bg-background border border-border rounded-xl focus:outline-none text-xs"
                >
                  <option value="" className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">All Methods</option>
                  {['Cash', 'Credit Card', 'Debit Card', 'Bank Transfer', 'UPI', 'PayPal', 'Other'].map(p => (
                    <option key={p} value={p} className="bg-card text-foreground dark:bg-zinc-950 dark:text-white">{p}</option>
                  ))}
                </select>
              </div>

              {/* Amount Range */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-muted-foreground">Amount Range</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={amountMin}
                    onChange={(e) => setAmountMin(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl focus:outline-none text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={amountMax}
                    onChange={(e) => setAmountMax(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl focus:outline-none text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-border flex space-x-2">
              <button 
                onClick={clearFilters}
                className="flex-1 py-2.5 bg-secondary text-foreground hover:bg-secondary/80 rounded-xl text-xs font-semibold"
              >
                Reset
              </button>
              <button 
                onClick={() => setShowFiltersDrawer(false)}
                className="flex-1 py-2.5 bg-primary text-primary-foreground hover:bg-primary/95 rounded-xl text-xs font-semibold"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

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
export default Transactions;
