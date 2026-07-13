import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Receipt, 
  Calendar, 
  TrendingUp, 
  PiggyBank, 
  Sparkles, 
  Settings, 
  Bell, 
  LogOut, 
  Plus, 
  Sun, 
  Moon, 
  Laptop, 
  Menu,
  X,
  CheckCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { syncOfflineTransactions } from '../utils/offlineSync';

interface LayoutProps {
  onOpenAddExpense: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ onOpenAddExpense }) => {
  const { user, logout, toggleTheme, token } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Fetch notifications
  const fetchNotifications = async () => {
    if (!token) return;
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/notifications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 20000); // refresh notifications every 20s
    return () => clearInterval(interval);
  }, [token]);

  useEffect(() => {
    if (token) {
      syncOfflineTransactions(token);

      const handleOnline = () => {
        syncOfflineTransactions(token);
      };
      window.addEventListener('online', handleOnline);
      return () => window.removeEventListener('online', handleOnline);
    }
  }, [token]);

  const markAllRead = async () => {
    if (!token) return;
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/notifications/read-all`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteNotification = async (id: string) => {
    if (!token) return;
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/notifications/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setNotifications(prev => prev.filter(n => n._id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const menuItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Transactions', path: '/transactions', icon: Receipt },
    { name: 'Calendar', path: '/calendar', icon: Calendar },
    { name: 'Analytics & Budgets', path: '/analytics', icon: TrendingUp },
    { name: 'Goals & EMIs', path: '/goals', icon: PiggyBank },
    { name: 'AI Coach', path: '/ai-coach', icon: Sparkles },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* SIDEBAR FOR DESKTOP */}
      <aside className="hidden md:flex flex-col w-64 glassmorphism border-r border-border h-screen sticky top-0 z-40 p-4">
        {/* Brand Logo */}
        <div className="flex items-center space-x-3 px-3 py-4 mb-6">
          <img src="/logo.png" alt="Ledge Logo" className="h-32 w-auto object-contain -ml-6 -my-8" />
        </div>

        {/* User Card */}
        <div className="flex items-center space-x-3 p-3 bg-secondary/30 rounded-xl mb-6">
          <div className="w-10 h-10 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-sm border border-primary/20 uppercase">
            {user?.username?.substring(0, 2) || 'US'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate leading-none mb-1">{user?.username}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 space-y-1">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                  isActive 
                    ? 'bg-primary text-primary-foreground shadow-md shadow-primary/10' 
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`}
              >
                <item.icon className={`w-5 h-5 transition-transform group-hover:scale-105`} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-border space-y-2">
          <button 
            onClick={onOpenAddExpense}
            className="w-full flex items-center justify-center space-x-2 py-2.5 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/95 shadow-md shadow-primary/10 transition-all text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
          
          <button 
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm text-destructive hover:bg-destructive/10 font-medium transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MOBILE HEADER */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 glass-nav h-16 px-4 md:px-8 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button 
              className="md:hidden p-2 hover:bg-secondary rounded-lg"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
            <div>
              <h1 className="font-semibold text-sm text-muted-foreground hidden md:block">
                {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </h1>
              <img src="/logo.png" alt="Ledge Logo" className="h-20 w-auto object-contain md:hidden -ml-3 -my-5" />
            </div>
          </div>

          <div className="flex items-center space-x-2 md:space-x-4">
            {/* Theme Toggle Menu */}
            <div className="relative">
              <button 
                onClick={() => setShowThemeMenu(!showThemeMenu)}
                className="p-2 hover:bg-secondary rounded-xl transition-all"
              >
                <Sun className="w-5 h-5 block dark:hidden" />
                <Moon className="w-5 h-5 hidden dark:block" />
              </button>
              {showThemeMenu && (
                <div className="absolute right-0 mt-2 w-36 glassmorphism rounded-xl border border-border shadow-lg p-1 z-50">
                  {(['light', 'dark', 'system'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => {
                        toggleTheme(t);
                        setShowThemeMenu(false);
                      }}
                      className="w-full text-left px-3 py-1.5 text-xs font-medium rounded-lg hover:bg-secondary capitalize flex items-center space-x-2"
                    >
                      {t === 'light' && <Sun className="w-3.5 h-3.5" />}
                      {t === 'dark' && <Moon className="w-3.5 h-3.5" />}
                      {t === 'system' && <Laptop className="w-3.5 h-3.5" />}
                      <span>{t}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 hover:bg-secondary rounded-xl relative transition-all"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-primary text-[10px] font-bold text-primary-foreground rounded-full flex items-center justify-center border border-background">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notifications Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 max-h-[400px] overflow-y-auto glassmorphism rounded-xl border border-border shadow-2xl z-50 flex flex-col p-4">
                  <div className="flex items-center justify-between border-b border-border pb-3 mb-3">
                    <span className="font-semibold text-sm">Notifications</span>
                    {unreadCount > 0 && (
                      <button 
                        onClick={markAllRead} 
                        className="text-xs font-semibold text-primary hover:underline flex items-center"
                      >
                        <CheckCheck className="w-3.5 h-3.5 mr-1" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[250px]">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-6">All caught up! No notifications.</p>
                    ) : (
                      notifications.map((notif) => (
                        <div 
                          key={notif._id} 
                          className={`p-3 rounded-xl border transition-all relative group ${
                            notif.read ? 'bg-secondary/20 border-transparent' : 'bg-primary/5 border-primary/20'
                          }`}
                        >
                          <button 
                            onClick={() => deleteNotification(notif._id)}
                            className="absolute top-3 right-3 text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <h4 className="font-bold text-xs pr-4">{notif.title}</h4>
                          <p className="text-[11px] text-muted-foreground mt-1 leading-snug">{notif.message}</p>
                          <span className="text-[9px] text-muted-foreground/60 block mt-2">
                            {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Mobile menu trigger */}
            <div className="w-8 h-8 md:hidden rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs uppercase">
              {user?.username?.substring(0, 2) || 'US'}
            </div>
          </div>
        </header>

        {/* PAGE CONTENT CONTAINER */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-24 md:pb-8">
          <div className="max-w-6xl mx-auto fade-in-slide">
            <Outlet />
          </div>
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 glassmorphism border-t border-border z-40 px-6 flex items-center justify-between">
        <Link 
          to="/" 
          className={`flex flex-col items-center p-2 text-xs font-medium ${
            location.pathname === '/' ? 'text-primary' : 'text-muted-foreground'
          }`}
        >
          <LayoutDashboard className="w-5 h-5 mb-1" />
          <span>Home</span>
        </Link>
        <Link 
          to="/transactions" 
          className={`flex flex-col items-center p-2 text-xs font-medium ${
            location.pathname === '/transactions' ? 'text-primary' : 'text-muted-foreground'
          }`}
        >
          <Receipt className="w-5 h-5 mb-1" />
          <span>Txns</span>
        </Link>
        
        {/* Floating Centered Action Button */}
        <div className="relative -top-4">
          <button 
            onClick={onOpenAddExpense}
            className="p-4 bg-primary text-primary-foreground rounded-full shadow-lg shadow-primary/30 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>

        <Link 
          to="/ai-coach" 
          className={`flex flex-col items-center p-2 text-xs font-medium ${
            location.pathname === '/ai-coach' ? 'text-primary' : 'text-muted-foreground'
          }`}
        >
          <Sparkles className="w-5 h-5 mb-1" />
          <span>Gemini</span>
        </Link>
        <Link 
          to="/settings" 
          className={`flex flex-col items-center p-2 text-xs font-medium ${
            location.pathname === '/settings' ? 'text-primary' : 'text-muted-foreground'
          }`}
        >
          <Settings className="w-5 h-5 mb-1" />
          <span>Settings</span>
        </Link>
      </div>

      {/* MOBILE FULLSCREEN MENU DRAW ER */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-background/95 z-50 p-6 flex flex-col">
          <div className="flex justify-between items-center mb-8">
            <span className="font-extrabold text-xl">Menu</span>
            <button onClick={() => setMobileMenuOpen(false)} className="p-2">
              <X className="w-6 h-6" />
            </button>
          </div>
          <nav className="flex-1 space-y-4 flex flex-col justify-center text-center">
            {menuItems.map((item) => (
              <Link
                key={item.name}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`text-2xl font-bold ${
                  location.pathname === item.path ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>
          <button 
            onClick={() => {
              setMobileMenuOpen(false);
              handleLogout();
            }}
            className="w-full py-3 bg-destructive/10 text-destructive rounded-xl font-semibold"
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
};
export default Layout;
