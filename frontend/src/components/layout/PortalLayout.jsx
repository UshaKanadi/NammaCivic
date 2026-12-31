
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import "./PortalLayout.css";

function PortalLayout({
  title,
  role,
  navigation = [],
  children,
}) {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  let user = {};

  try {
    user = JSON.parse(localStorage.getItem("nammaCivicUser")) || {};
  } catch {
    user = {};
  }

  const handleLogout = () => {
    localStorage.removeItem("nammaCivicToken");
    localStorage.removeItem("nammaCivicUser");
    navigate("/login", { replace: true });
  };

  const displayName = user.fullName || user.name || "User";

  return (
    <div className="portal-layout">
      {mobileMenuOpen && (
        <button
          className="portal-sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`portal-sidebar ${
          mobileMenuOpen ? "portal-sidebar-open" : ""
        }`}
      >
        <div className="portal-brand">
          <div className="portal-brand-icon">N</div>
          <div>
            <h2>NammaCivic</h2>
            <span>{role} Portal</span>
          </div>
        </div>

        <nav className="portal-navigation">
          <p className="portal-nav-heading">MENU</p>

          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `portal-nav-link ${isActive ? "active" : ""}`
              }
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className="portal-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="portal-sidebar-bottom">
          <div className="portal-user-mini">
            <div className="portal-avatar">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="portal-user-info">
              <strong>{displayName}</strong>
              <span>{role}</span>
            </div>
          </div>

          <button
            className="portal-logout-button"
            onClick={handleLogout}
          >
            <span>↪</span> Logout
          </button>
        </div>
      </aside>

      <div className="portal-main">
        <header className="portal-topbar">
          <button
            className="portal-menu-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation"
          >
            ☰
          </button>

          <div className="portal-page-heading">
            <h1>{title}</h1>
            <p>Welcome to your NammaCivic workspace</p>
          </div>

          <div className="portal-topbar-user">
            <div className="portal-avatar">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{displayName}</strong>
              <span>{role}</span>
            </div>
          </div>
        </header>

        <main className="portal-content">
          {children}
        </main>

        <footer className="portal-footer">
          © {new Date().getFullYear()} NammaCivic · Building better communities
        </footer>
      </div>
    </div>
  );
}

export default PortalLayout;
