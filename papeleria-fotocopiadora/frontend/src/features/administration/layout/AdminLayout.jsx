import { useEffect, useState } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { NavLink, Outlet } from "react-router-dom";
import LogoutButton from "../../../auth/LogoutButton";
import { PERMISSIONS } from "../../../auth/permissions";
import "./AdminLayout.css";

function getTokenPermissions(token) {
  const payload = token.split(".")[1];

  const decodedPayload = JSON.parse(
    atob(payload.replace(/-/g, "+").replace(/_/g, "/")),
  );

  return decodedPayload.permissions ?? [];
}

export default function AdminLayout() {
  const { getAccessTokenSilently } = useAuth0();
  const [permissions, setPermissions] = useState(null);

  useEffect(() => {
    let isActive = true;

    async function loadPermissions() {
      try {
        const token = await getAccessTokenSilently();
        const tokenPermissions = getTokenPermissions(token);

        if (isActive) {
          setPermissions(tokenPermissions);
        }
      } catch {
        if (isActive) {
          setPermissions([]);
        }
      }
    }

    loadPermissions();

    return () => {
      isActive = false;
    };
  }, [getAccessTokenSilently]);

  return (
    <div className="admin-layout">
      <header className="admin-layout__header">
        <h1 className="admin-layout__title">
          Papelería-Fotocopiadora Ticona
        </h1>

        <LogoutButton />
      </header>

      <nav className="admin-layout__navigation">
        {permissions?.includes(PERMISSIONS.PRODUCTS_CREATE) && (
          <NavLink
            to="/administracion/productos"
            className={({ isActive }) =>
              `admin-layout__link ${isActive ? "admin-layout__link--active" : ""}`
            }
          >
            Productos
          </NavLink>
        )}

        {permissions?.includes(PERMISSIONS.SALES_READ) && (
          <NavLink
            to="/administracion/ventas"
            className={({ isActive }) =>
              `admin-layout__link ${isActive ? "admin-layout__link--active" : ""}`
            }
          >
            Ventas
          </NavLink>
        )}

        {permissions?.includes(PERMISSIONS.INVENTORY_HISTORY_READ) && (
          <NavLink
            to="/administracion/historial"
            className={({ isActive }) =>
              `admin-layout__link ${isActive ? "admin-layout__link--active" : ""}`
            }
          >
            Historial
          </NavLink>
        )}

        {permissions?.includes(PERMISSIONS.PRODUCTS_READ) &&
          permissions?.includes(PERMISSIONS.SALES_CREATE) && (
            <NavLink
              to="/tienda"
              className={({ isActive }) =>
                `admin-layout__link ${isActive ? "admin-layout__link--active" : ""}`
              }
            >
              Catálogo
            </NavLink>
          )}

        {permissions?.includes(PERMISSIONS.METRICS_READ) && (
          <NavLink
            to="/tienda/metricas"
            className={({ isActive }) =>
              `admin-layout__link ${isActive ? "admin-layout__link--active" : ""}`
            }
          >
            Métricas
          </NavLink>
        )}
      </nav>

      <main className="admin-layout__content">
        <Outlet />
      </main>
    </div>
  );
}