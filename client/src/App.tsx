import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { AppProvider, useAppContext } from './context/AppContext';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { Home } from './pages/Home';
import { Send } from './pages/Send';
import { Activity } from './pages/Activity';
import { Settings } from './pages/Settings';
import { DesktopSidebar } from './components/DesktopSidebar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileHeader } from './components/MobileHeader';
import { Deposit } from './pages/Deposit';
import { Withdrawal } from './pages/Withdraw';
import { ReportIssue } from './pages/ReportIssue';
import { Help } from './pages/Help';
import { Devices } from './pages/Devices';
import { pushNotificationService } from './services/pushNotifications';


function AppContent() {
  const { isAuthenticated, isLoading, activeTab, setActiveTab } = useAppContext();
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
  pushNotificationService.register();
}, []);

  useEffect(() => {
    const pathname = location.pathname;
    if (pathname === '/')              setActiveTab('home');
    else if (pathname === '/send')     setActiveTab('send');
    else if (pathname === '/withdraw') setActiveTab('withdraw');
    else if (pathname === '/deposit')  setActiveTab('deposit');
    else if (pathname === '/activity') setActiveTab('activity');
    else if (pathname === '/settings') setActiveTab('settings');
  }, [location.pathname, setActiveTab]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-100 dark:bg-[#080c14]">
        <div className="text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-500 mx-auto" />
          <p className="mt-4 text-slate-500 dark:text-slate-400 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login"  element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="*"       element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-[#080c14] text-slate-900 dark:text-slate-50 transition-colors duration-300">

      {/* ── Desktop ── */}
      {!isMobile && (
        <div className="hidden lg:flex h-screen overflow-hidden">
          {/* Sidebar: fixed height, no scroll */}
          <div className="flex-shrink-0 h-screen overflow-y-auto">
            <DesktopSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
          </div>
          {/* Main content: scrolls independently */}
          <main className="flex-1 h-screen overflow-y-auto">
            <div className="p-8 max-w-5xl">
              <Routes>
                <Route path="/"               element={<Home />} />
                <Route path="/send"           element={<Send />} />
                <Route path="/activity"       element={<Activity />} />
                <Route path="/settings"       element={<Settings />} />
                <Route path="/deposit"        element={<Deposit />} />
                <Route path="/withdraw"       element={<Withdrawal />} />
                <Route path="/help"           element={<Help />} />
                <Route path="/report-issue"   element={<ReportIssue />} />
                <Route path="/devices"        element={<Devices />} />
                <Route path="*"               element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </main>
        </div>
      )}

      {/* ── Mobile ── */}
      {isMobile && (
        <div className="lg:hidden flex flex-col min-h-[100dvh]">
          <MobileHeader activeTab={activeTab} />
          <div className="flex-1 overflow-y-auto pb-24">
            <Routes>
              <Route path="/"               element={<Home />} />
              <Route path="/send"           element={<Send />} />
              <Route path="/activity"       element={<Activity />} />
              <Route path="/settings"       element={<Settings />} />
              <Route path="/deposit"        element={<Deposit />} />
              <Route path="/withdraw"       element={<Withdrawal />} />
              <Route path="/help"           element={<Help />} />
              <Route path="/report-issue"   element={<ReportIssue />} />
              <Route path="/devices"        element={<Devices />} />
              <Route path="*"               element={<Navigate to="/" replace />} />
            </Routes>
          </div>
          <MobileBottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
        </div>
      )}

    </div>
  );
}

export function App() {
  return (
    <Router>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </Router>
  );
}

export default App;