import { NavLink, Outlet } from "react-router-dom";
import LogoutButton from "../../../auth/LogoutButton";
import "./AdminLayout.css";

export default function AdminLayout() {
  return (
    <div className="admin-layout">
      <header className="admin-layout__header">
        <h1 className="admin-layout__title">
          Papelería-Fotocopiadora Ticona
        </h1>

        <LogoutButton />
      </header>

      <nav className="admin-layout__navigation">
        <NavLink
          to="/administracion/productos"
          className={({ isActive }) =>
            `admin-layout__link ${isActive ? "admin-layout__link--active" : ""}`
          }
        >
          Productos
        </NavLink>

        <NavLink
          to="/administracion/ventas"
          className={({ isActive }) =>
            `admin-layout__link ${isActive ? "admin-layout__link--active" : ""}`
          }
        >
          Ventas
        </NavLink>

        <NavLink
          to="/administracion/historial"
          className={({ isActive }) =>
            `admin-layout__link ${isActive ? "admin-layout__link--active" : ""}`
          }
        >
          Historial
        </NavLink>
      </nav>

      <main className="admin-layout__content">
        <Outlet />
      </main>
    </div>
  );
}