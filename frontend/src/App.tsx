import { useEffect, useState, useRef } from "react";
import { BookOpen, Columns, LogOut, Loader2 } from "lucide-react";
import { format, addDays, subDays } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useStore } from "./store";
import type { ViewType } from "./store";
import QuadrantView from "./components/QuadrantView";
import JournalView from "./components/JournalView";
import KanbanView from "./components/KanbanView";
import LoginPage from "./components/LoginPage";
import { fetchTasks, fetchMe, setToken, getToken } from "./api";

const NAV_ITEMS: { key: ViewType; label: string; icon: React.ReactNode }[] = [
  { key: "quadrant", label: "日程", icon: <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2.5" y="3.5" width="15" height="14" rx="2" fill="#3b82f6" stroke="#3b82f6" strokeWidth="1"/><rect x="2.5" y="3.5" width="15" height="5" rx="2" fill="#93c5fd"/><path d="M6 2v3M14 2v3" stroke="#1d4ed8" strokeWidth="1.2" strokeLinecap="round"/><text x="10" y="13" textAnchor="middle" fill="#1e40af" fontSize="7" fontWeight="bold">日</text></svg> },
  { key: "kanban", label: "看板", icon: <Columns size={20} /> },
  { key: "journal", label: "日志", icon: <BookOpen size={20} /> },
];

function DateHeader() {
  const { currentDate, setCurrentDate } = useStore();
  const dateRef = useRef<HTMLInputElement>(null);
  const datePickerOpen = useRef(false);

  const goToday = () => setCurrentDate(format(new Date(), "yyyy-MM-dd"));
  const toggleDatePicker = () => {
    if (!dateRef.current) return;
    if (datePickerOpen.current) {
      dateRef.current.blur();
      datePickerOpen.current = false;
    } else {
      dateRef.current.showPicker();
      datePickerOpen.current = true;
    }
  };
  const goPrev = () =>
    setCurrentDate(format(subDays(new Date(currentDate), 1), "yyyy-MM-dd"));
  const goNext = () =>
    setCurrentDate(format(addDays(new Date(currentDate), 1), "yyyy-MM-dd"));

  const dateObj = new Date(currentDate);
  const weekDay = ["日","一","二","三","四","五","六"][dateObj.getDay()];
  const displayDate = `${dateObj.getMonth()+1}月${dateObj.getDate()}日`;

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-center relative">
      <div className="absolute left-6 flex items-center gap-2 text-sm font-medium text-gray-400 cursor-pointer">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-gray-400"><rect x="1" y="1" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.2" fill="none"/><rect x="9" y="1" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.2" fill="none"/><rect x="1" y="9" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.2" fill="none"/><rect x="9" y="9" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.2" fill="none"/></svg>
          <span>工作象限</span>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="text-gray-400"><path d="M3 5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
      <div className="flex items-center gap-1.5">
        <button onClick={goPrev} className="p-1 text-gray-400 hover:text-blue-500 transition-colors cursor-pointer">
          <ChevronLeft size={20} strokeWidth={1.5} className="cursor-pointer" />
        </button>
        <button onClick={toggleDatePicker} className="flex items-center gap-1 px-1 text-gray-500 hover:text-blue-500 transition-colors cursor-pointer">
          <span className="text-sm font-medium">{displayDate}</span>
          <span className="text-sm">星期{weekDay}</span>
          <svg width="10" height="6" viewBox="0 0 10 6" fill="none"><path d="M1 1l4 4 4-4" fill="currentColor" stroke="currentColor" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <button onClick={goNext} className="p-1 text-gray-400 hover:text-blue-500 transition-colors cursor-pointer">
          <ChevronRight size={20} strokeWidth={1.5} className="cursor-pointer" />
        </button>
        <input
          ref={dateRef}
          type="date"
          value={currentDate}
          onChange={(e) => setCurrentDate(e.target.value)} onBlur={() => { datePickerOpen.current = false; }}
          className="absolute opacity-0 pointer-events-none"
        />
      </div>
      <button
        onClick={goToday}
        className="absolute right-6 px-3 py-1.5 text-xs rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition-colors cursor-pointer"
      >
        今天
      </button>
    </header>
  );
}

export default function App() {
  const {
    view, setView, currentDate, setTasks,
    user, setUser, authChecked, setAuthChecked,
  } = useStore();

  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedToken = getToken();
    if (savedToken) {
      fetchMe()
        .then((u) => setUser(u))
        .catch(() => setToken(null))
        .finally(() => setAuthChecked(true));
    } else {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchTasks(currentDate).then(setTasks).catch(console.error);
    }
  }, [currentDate, user]);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setShowUserMenu(false); };
    if (showUserMenu) { document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h); }
  }, [showUserMenu]);

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 size={32} className="animate-spin text-blue-400" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const showDateHeader = view === "quadrant" || view === "kanban";

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setAuthChecked(true);
  };

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Sidebar */}
      <aside className="w-36 bg-gradient-to-b from-blue-500 to-blue-600 flex flex-col flex-shrink-0 relative shadow-xl rounded-2xl">
        {/* User */}
        <div className="px-3 py-3" ref={userMenuRef}>
          <div className="flex items-center gap-2 w-full">
          <button type="button" onClick={() => setShowUserMenu(!showUserMenu)} className="flex items-center gap-2 flex-1 min-w-0 group">
            <div className="w-8 h-8 rounded-full bg-white/15 text-white flex items-center justify-center text-xs font-bold flex-shrink-0 ring-1 ring-white/10 group-hover:ring-white/30 transition-all">
              {user.username.charAt(0).toUpperCase()}
            </div>
            <div className="text-left min-w-0">
              <span className="text-xs font-semibold text-white truncate block">{user.username}</span>
            </div>
          </button>
          <div className="relative group/bell flex-shrink-0">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="text-white/70 hover:text-white cursor-pointer transition-colors">
              <path d="M12 2a6 6 0 00-6 6v4l-2 4h16l-2-4V8a6 6 0 00-6-6z" />
              <path d="M9 20a3 3 0 006 0H9z" opacity="0.3" />
              <path d="M9 20a3 3 0 006 0" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            <div className="absolute right-0 top-full mt-1 px-2 py-0.5 bg-gray-800 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover/bell:opacity-100 transition-opacity pointer-events-none z-[9999]">
              通知
            </div>
          </div>
        </div>
          {showUserMenu && (
            <div className="absolute left-2 top-12 w-36 bg-white rounded-xl shadow-xl border border-gray-100 py-1 z-[9999] animate-slide-down overflow-hidden">
              <div className="px-3 py-1.5 text-[10px] text-gray-400 uppercase tracking-wider">{user.username}</div>
              <button type="button" onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-red-50 hover:text-red-500 transition-colors">
                <LogOut size={14} />
                éåºç»å½
              </button>
            </div>
          )}
        </div>
        <div className="mx-3 border-t border-white/10" />
        {/* Navigation */}
        <nav className="flex-1 px-2 py-2 space-y-0.5">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              onClick={() => setView(item.key)}
              className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium transition-all duration-200 cursor-pointer ${
                view === item.key
                  ? "bg-white text-blue-600 shadow-md"
                  : "text-blue-200 hover:bg-white hover:text-blue-600 hover:shadow-md"
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {showDateHeader && <DateHeader />}
        <main className="flex-1 p-1 overflow-visible">
          {view === "quadrant" && <QuadrantView />}
          {view === "kanban" && <KanbanView />}
          {view === "journal" && (
            <div className="h-full">
              <JournalView />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}


