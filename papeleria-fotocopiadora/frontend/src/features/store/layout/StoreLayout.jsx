import { useEffect, useState } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { NavLink, Outlet } from "react-router-dom";
import LogoutButton from "../../../auth/LogoutButton";
import { PERMISSIONS } from "../../../auth/permissions";
import "./StoreLayout.css";

function getTokenPermissions(token) {
  const payload = token.split(".")[1];

  const decodedPayload = JSON.parse(
    atob(payload.replace(/-/g, "+").replace(/_/g, "/")),
  );

  return decodedPayload.permissions ?? [];
}

export default function StoreLayout() {
  const { getAccessTokenSilently } = useAuth0();
  const [permissions, setPermissions] = useState(null);

  useEffect(() => {
    let isActive = true;

    async function loadPermissions() {
      try {
        const token = await getAccessTokenSilently();

        if (isActive) {
          setPermissions(getTokenPermissions(token));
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

  const canAccessProducts = permissions?.includes(
    PERMISSIONS.PRODUCTS_CREATE,
  );

  const canAccessSales = permissions?.includes(
    PERMISSIONS.SALES_READ,
  );

  const canAccessHistory = permissions?.includes(
    PERMISSIONS.INVENTORY_HISTORY_READ,
  );

  const canAccessCatalog =
    permissions?.includes(PERMISSIONS.PRODUCTS_READ) &&
    permissions?.includes(PERMISSIONS.SALES_CREATE);

  const canAccessMetrics = permissions?.includes(
    PERMISSIONS.METRICS_READ,
  );

  return (
    <div className="store-layout">
      <header className="store-layout__header">
        <h1 className="store-layout__title">
          Papelería-Fotocopiadora Ticona
        </h1>

        <LogoutButton />
      </header>

      <nav className="store-layout__navigation">
        {canAccessProducts && (
          <NavLink
            to="/administracion/productos"
            className={({ isActive }) =>
              `store-layout__link ${isActive ? "store-layout__link--active" : ""}`
            }
          >
            Productos
          </NavLink>
        )}

        {canAccessSales && (
          <NavLink
            to="/administracion/ventas"
            className={({ isActive }) =>
              `store-layout__link ${isActive ? "store-layout__link--active" : ""}`
            }
          >
            Ventas
          </NavLink>
        )}

        {canAccessHistory && (
          <NavLink
            to="/administracion/historial"
            className={({ isActive }) =>
              `store-layout__link ${isActive ? "store-layout__link--active" : ""}`
            }
          >
            Historial
          </NavLink>
        )}

        {canAccessCatalog && (
          <NavLink
            to="/tienda"
            end
            className={({ isActive }) =>
              `store-layout__link ${isActive ? "store-layout__link--active" : ""}`
            }
          >
            Catálogo
          </NavLink>
        )}

        {canAccessMetrics && (
          <NavLink
            to="/tienda/metricas"
            className={({ isActive }) =>
              `store-layout__link ${isActive ? "store-layout__link--active" : ""}`
            }
          >
            Métricas
          </NavLink>
        )}
      </nav>

      <main className="store-layout__content">
        <Outlet />
      </main>
    </div>
  );
}