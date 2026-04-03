import {
  CalendarDays,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  TableProperties,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import AdminConsolePage from "../pages/AdminConsolePage";
import AdminDashboardPage from "../pages/AdminDashboardPage";
import DashboardPage from "../pages/DashboardPage";
import MarkAttendancePage from "../pages/MarkAttendancePage";
import MyAttendancePage from "../pages/MyAttendancePage";
import { type Session, clearSession } from "../types";

type Page =
  | "mark"
  | "dashboard"
  | "my-attendance"
  | "admin-console"
  | "admin-dashboard";

interface NavItem {
  id: Page;
  label: string;
  Icon: React.FC<{ className?: string }>;
  roles: Array<"admin" | "employee">;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "mark",
    label: "Attendance",
    Icon: ClipboardCheck,
    roles: ["employee"],
  },
  {
    id: "my-attendance",
    label: "My Records",
    Icon: CalendarDays,
    roles: ["employee"],
  },
  {
    id: "dashboard",
    label: "Dashboard",
    Icon: LayoutDashboard,
    roles: ["admin"],
  },
  { id: "admin-console", label: "Console", Icon: Settings, roles: ["admin"] },
  {
    id: "admin-dashboard",
    label: "Records",
    Icon: TableProperties,
    roles: ["admin"],
  },
];

interface Props {
  session: Session;
  onLogout: () => void;
}

export default function MainLayout({ session, onLogout }: Props) {
  const visibleNav = NAV_ITEMS.filter((n) => n.roles.includes(session.role));
  const [activePage, setActivePage] = useState<Page>(
    visibleNav[0]?.id ?? "mark",
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);

  // Close sidebar on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        sidebarOpen &&
        sidebarRef.current &&
        !sidebarRef.current.contains(e.target as Node)
      ) {
        setSidebarOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [sidebarOpen]);

  function handleLogout() {
    clearSession();
    onLogout();
  }

  function handleNavClick(id: Page) {
    setActivePage(id);
    setSidebarOpen(false);
  }

  function renderPage() {
    switch (activePage) {
      case "mark":
        return <MarkAttendancePage session={session} />;
      case "dashboard":
        return <DashboardPage />;
      case "my-attendance":
        return <MyAttendancePage session={session} />;
      case "admin-console":
        return <AdminConsolePage />;
      case "admin-dashboard":
        return <AdminDashboardPage />;
    }
  }

  const initials = session.name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const activeItem = visibleNav.find((n) => n.id === activePage);

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Top header */}
      <header className="sticky top-0 z-50 bg-navy shadow-glow">
        <div className="flex items-center justify-between px-4 py-3 max-w-2xl mx-auto w-full">
          <div className="flex items-center gap-3">
            {/* Hamburger */}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              data-ocid="header.menu.button"
              aria-label="Open menu"
              className="w-8 h-8 flex items-center justify-center rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                <ClipboardCheck className="h-4 w-4 text-white" />
              </div>
              <span className="font-heading font-bold text-white tracking-tight text-base">
                AttendTrack
              </span>
            </div>
          </div>

          {/* Active page label */}
          {activeItem && (
            <span className="text-white/70 text-xs font-semibold tracking-wide hidden sm:block">
              {activeItem.label}
            </span>
          )}

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                <span className="text-[10px] font-bold text-white">
                  {initials}
                </span>
              </div>
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-white leading-tight">
                  {session.name}
                </p>
                <p className="text-[10px] text-white/60 capitalize">
                  {session.role}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              data-ocid="header.lock_session.button"
              title="Lock Session"
              className="w-8 h-8 flex items-center justify-center rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <div
        ref={sidebarRef}
        className={`fixed top-0 left-0 z-50 h-full w-64 bg-navy shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
              <ClipboardCheck className="h-5 w-5 text-white" />
            </div>
            <span className="font-heading font-bold text-white text-base tracking-tight">
              AttendTrack
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User info */}
        <div className="px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <span className="text-sm font-bold text-white">{initials}</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {session.name}
              </p>
              <p className="text-[10px] text-white/50 capitalize">
                {session.role}
              </p>
            </div>
          </div>
        </div>

        {/* Nav items */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
          {visibleNav.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                data-ocid={`nav.${item.id}.link`}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-150 w-full text-left ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "text-white/60 hover:bg-white/10 hover:text-white"
                }`}
              >
                <item.Icon className="h-5 w-5 shrink-0" />
                {item.label}
                {isActive && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="px-3 pb-6">
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-white/60 hover:bg-white/10 hover:text-white transition-all duration-150 w-full text-left"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            Lock Session
          </button>
        </div>
      </div>

      {/* Page content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-2xl mx-auto w-full">{renderPage()}</div>
      </main>
    </div>
  );
}
