import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { ForgotPassword } from './pages/ForgotPassword';
import { Dashboard } from './pages/Dashboard';
import { Transactions } from './pages/Transactions';
import { Calendar } from './pages/Calendar';
import { Analytics } from './pages/Analytics';
import { Goals } from './pages/Goals';
import { AICoach } from './pages/AICoach';
import { Settings } from './pages/Settings';
import { AddExpenseModal } from './components/AddExpenseModal';

export const App: React.FC = () => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [txnToEdit, setTxnToEdit] = useState<any>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const triggerRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const handleOpenAdd = () => {
    setTxnToEdit(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (txn: any) => {
    setTxnToEdit(txn);
    setIsAddModalOpen(true);
  };

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Authentication routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Protected Application routes */}
          <Route element={<Layout onOpenAddExpense={handleOpenAdd} />}>
            <Route path="/" element={
              <ProtectedRoute>
                <Dashboard onOpenAddExpense={handleOpenAdd} onEditTransaction={handleOpenEdit} refreshTrigger={refreshTrigger} />
              </ProtectedRoute>
            } />
            <Route path="/transactions" element={
              <ProtectedRoute>
                <Transactions onEditTransaction={handleOpenEdit} refreshTrigger={refreshTrigger} />
              </ProtectedRoute>
            } />
            <Route path="/calendar" element={
              <ProtectedRoute>
                <Calendar refreshTrigger={refreshTrigger} />
              </ProtectedRoute>
            } />
            <Route path="/analytics" element={
              <ProtectedRoute>
                <Analytics refreshTrigger={refreshTrigger} />
              </ProtectedRoute>
            } />
            <Route path="/goals" element={
              <ProtectedRoute>
                <Goals refreshTrigger={refreshTrigger} />
              </ProtectedRoute>
            } />
            <Route path="/ai-coach" element={
              <ProtectedRoute>
                <AICoach />
              </ProtectedRoute>
            } />
            <Route path="/settings" element={
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            } />
          </Route>

          {/* Fallback redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        {/* Global Transaction Modal Overlay */}
        <AddExpenseModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSuccess={triggerRefresh}
          transactionToEdit={txnToEdit}
        />
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
