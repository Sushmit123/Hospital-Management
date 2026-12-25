import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  Bell,
  CalendarClock,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Stethoscope,
  UsersRound,
  X,
} from "lucide-react";
import { signOut } from "../features/auth/authSlice.js";
import "./AppShell.css";

const adminNav = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/patients", label: "Patients", icon: ClipboardList },
  { to: "/team", label: "Care team", icon: UsersRound },
];

const nurseNav = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/patients", label: "My patients", icon: ClipboardList },
  { to: "/medications", label: "Medication rounds", icon: CalendarClock },
];

function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const navigation = user?.role === "ADMIN" ? adminNav : nurseNav;
  const currentPage = navigation.find(
    (item) => item.to === location.pathname || (item.to !== "/" && location.pathname.startsWith(item.to)),
  );

  function handleSignOut() {
    dispatch(signOut());
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <button aria-label="Close menu" className="sidebar-scrim" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar${sidebarOpen ? " sidebar-open" : ""}`}>
        <div className="brand-lockup">
          <span className="brand-symbol"><Stethoscope size={21} /></span>
          <span className="brand-name">careflow<span>.</span></span>
          <button aria-label="Close menu" className="mobile-close icon-button" onClick={() => setSidebarOpen(false)}>
            <X size={19} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              className={({ isActive }) => `nav-link${isActive ? " nav-link-active" : ""}`}
              end={end}
              key={to}
              onClick={() => setSidebarOpen(false)}
              to={to}
            >
              <Icon size={19} strokeWidth={1.8} />
              <span>{label}</span>
              {label === "Medication rounds" && <span className="nav-indicator" />}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <span className="help-icon"><Activity size={17} /></span>
            <div><strong>Care, connected.</strong><span>Your team's daily hub.</span></div>
          </div>
          <button className="profile-switcher" onClick={() => setProfileOpen((open) => !open)} type="button">
            <span className="avatar">{initials(user?.full_name)}</span>
            <span className="profile-text"><strong>{user?.full_name}</strong><small>{user?.role === "ADMIN" ? "Administrator" : "Nurse"}</small></span>
            <ChevronDown className={profileOpen ? "rotate-chevron" : ""} size={16} />
          </button>
          {profileOpen && (
            <button className="signout-menu" onClick={handleSignOut} type="button">
              <LogOut size={16} /> Sign out
            </button>
          )}
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button aria-label="Open menu" className="mobile-menu icon-button" onClick={() => setSidebarOpen(true)}>
            <Menu size={21} />
          </button>
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{currentPage?.label || "Patient details"}</strong></div>
          <div className="topbar-actions">
            <span className="today-label">{new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(new Date())}</span>
            <button aria-label="Notifications" className="notification-button icon-button" title="No new notifications">
              <Bell size={19} />
              <i />
            </button>
            <span className="avatar topbar-avatar">{initials(user?.full_name)}</span>
          </div>
        </header>
        <div className="page-content"><Outlet /></div>
      </main>
    </div>
  );
}
