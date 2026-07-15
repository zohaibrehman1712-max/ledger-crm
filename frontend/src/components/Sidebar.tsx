import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: "◱" },
  { to: "/clients", label: "Clients", icon: "☰" },
  { to: "/pipeline", label: "Pipeline", icon: "▤" },
  { to: "/meetings", label: "Meetings", icon: "◷" },
  { to: "/reports", label: "Reports", icon: "▥" },
];

const ADMIN_NAV_ITEMS = [
  { to: "/invoices", label: "Invoices", icon: "𝍒" },
  { to: "/quotes", label: "Quotes", icon: "☐" },
  { to: "/documents", label: "Documents", icon: "⌸" },
  { to: "/company", label: "Company", icon: "🏢" },
];

export default function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="flex h-full flex-col bg-ink text-white">
      <div className="px-6 py-6 border-b border-white/10">
        <div>
          <span className="font-display text-lg font-semibold tracking-tight">Ledger</span>
          <span className="font-display text-lg font-semibold text-accent-light">CRM</span>
        </div>
        <p className="text-xs text-white/40 mt-1 truncate">{user?.companyName}</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-card px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? "bg-accent text-white" : "text-white/60 hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <span className="w-4 text-center">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}

        {user?.role === "admin" && (
          <>
            <p className="px-3 pt-4 pb-1 text-[10px] font-semibold uppercase tracking-wider text-white/30">Admin</p>
            {ADMIN_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-card px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive ? "bg-accent text-white" : "text-white/60 hover:bg-white/5 hover:text-white"
                  }`
                }
              >
                <span className="w-4 text-center">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </>
        )}

        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-card px-3 py-2.5 text-sm font-medium transition-colors mt-4 ${
              isActive ? "bg-accent text-white" : "text-white/60 hover:bg-white/5 hover:text-white"
            }`
          }
        >
          <span className="w-4 text-center">⚙</span>
          Settings
        </NavLink>
      </nav>

      <div className="border-t border-white/10 px-4 py-4">
        <div className="mb-3">
          <p className="text-sm font-medium truncate">{user?.name}</p>
          <p className="text-xs text-white/40 capitalize">{user?.role}</p>
        </div>
        <button
          onClick={handleLogout}
          className="w-full rounded-card border border-white/15 px-3 py-2 text-xs font-medium text-white/70 hover:bg-white/5 hover:text-white transition-colors"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
