import { useTranslation } from "react-i18next";
import { NavLink, Outlet } from "react-router-dom";
import {
  ChartNoAxesCombined,
  Languages,
  PackageSearch,
  Package,
} from "lucide-react";

function AppShell() {
  const { t, i18n } = useTranslation();

  function changeLanguage(language: string) {
    void i18n.changeLanguage(language);
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <NavLink className="brand" to="/" aria-label={t("brand.name")}>
          <span className="brand-mark">
            <Package size={21} strokeWidth={2.1} />
          </span>
          <span className="brand-copy">
            <strong>{t("brand.name")}</strong>
            <span>{t("brand.descriptor")}</span>
          </span>
        </NavLink>
        <div className="nav-caption">{t("navigation.workspace")}</div>
        <nav className="primary-nav" aria-label={t("navigation.workspace")}>
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          >
            <ChartNoAxesCombined size={18} aria-hidden="true" />
            <span>{t("navigation.dashboard")}</span>
          </NavLink>
          <NavLink
            to="/parcels"
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          >
            <PackageSearch size={18} aria-hidden="true" />
            <span>{t("navigation.parcels")}</span>
          </NavLink>
        </nav>
        <div className="sidebar-foot">
          <span className="online-indicator" aria-hidden="true" />
          <span>{t("header.workspace")}</span>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="mobile-brand">
            <span className="brand-mark">
              <Package size={19} aria-hidden="true" />
            </span>
            <strong>{t("brand.name")}</strong>
          </div>
          <div className="topbar-spacer" />
          <label className="language-control">
            <Languages size={17} aria-hidden="true" />
            <span className="visually-hidden">{t("header.language")}</span>
            <select
              aria-label={t("header.language")}
              value={i18n.resolvedLanguage === "en" ? "en" : "th"}
              onChange={(event) => changeLanguage(event.target.value)}
            >
              <option value="th">{t("header.thai")}</option>
              <option value="en">{t("header.english")}</option>
            </select>
          </label>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AppShell;
