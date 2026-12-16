import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth0 } from "@auth0/auth0-react";
import { useEffect, useState } from "react";
import ProtectedRoute from "../../auth/ProtectedRoute";
import LoginPage from "../../auth/LoginPage";
import LogoutButton from "../../auth/LogoutButton";
import { PERMISSIONS } from "../../auth/permissions";
import AdminLayout from "../../features/administration/layout/AdminLayout";
import ProductsPage from "../../features/administration/products/pages/ProductsPage";
import InventoryHistoryPage from "../../features/administration/history/pages/InventoryHistoryPage";
import SalesPage from "../../features/administration/sales/pages/SalesPage";
import StoreLayout from "../../features/store/layout/StoreLayout";
import StorePage from "../../features/store/pages/StorePage";
import MetricsPage from "../../features/store/pages/MetricsPage";

function PlaceholderPage({ title }) {
  return (
    <main>
      <h1>{title}</h1>
      <LogoutButton />
    </main>
  );
}

function UnauthorizedPage() {
  return (
    <main>
      <h1>No tienes permisos para acceder a esta página.</h1>
      <LogoutButton />
    </main>
  );
}

function LoadingPage() {
  return <main><p>Cargando...</p></main>;
}

function HomeRedirect() {
  const { isAuthenticated, isLoading, getAccessTokenSilently, loginWithRedirect } = useAuth0();
  const [destination, setDestination] = useState(null);

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      loginWithRedirect();
      return;
    }

    let isMounted = true;

    async function redirectUser() {
      try {
        const token = await getAccessTokenSilently();
        const payload = JSON.parse(
          atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
        );

        const permissions = payload.permissions ?? [];

        let path = "/unauthorized";

        if (permissions.includes(PERMISSIONS.PRODUCTS_CREATE)) {
          path = "/administracion/productos";
        } else if (permissions.includes(PERMISSIONS.INVENTORY_HISTORY_READ)) {
          path = "/administracion/historial";
        } else if (permissions.includes(PERMISSIONS.METRICS_READ)) {
          path = "/tienda/metricas";
        } else if (permissions.includes(PERMISSIONS.SALES_CREATE)) {
          path = "/tienda";
        }

        if (isMounted) setDestination(path);
      } catch {
        if (isMounted) setDestination("/unauthorized");
      }
    }

    redirectUser();

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, isLoading, getAccessTokenSilently, loginWithRedirect]);

  if (isLoading || !destination) {
    return <LoadingPage />;
  }

  return <Navigate to={destination} replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.PRODUCTS_CREATE]} />}>
        <Route element={<AdminLayout />}>
          <Route
            path="/administracion/productos"
            element={<ProductsPage />}
          />
        </Route>
      </Route>

      <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.SALES_READ]} />}>
        <Route element={<AdminLayout />}>
          <Route
            path="/administracion/ventas"
            element={<SalesPage />}
          />
        </Route>
      </Route>

      <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.INVENTORY_HISTORY_READ]} />}>
        <Route element={<AdminLayout />}>
          <Route
            path="/administracion/historial"
            element={<InventoryHistoryPage />}
          />
        </Route>
      </Route>

      <Route
        element={
          <ProtectedRoute
            requiredPermissions={[
              PERMISSIONS.PRODUCTS_READ,
              PERMISSIONS.SALES_CREATE,
            ]}
          />
        }
      >
        <Route element={<StoreLayout />}>
          <Route path="/tienda" element={<StorePage />} />
        </Route>
      </Route>

      <Route
        element={
          <ProtectedRoute
            requiredPermissions={[PERMISSIONS.METRICS_READ]}
          />
        }
      >
        <Route element={<StoreLayout />}>
          <Route
            path="/tienda/metricas"
            element={<MetricsPage />}
          />
        </Route>
      </Route>

      <Route path="/" element={<HomeRedirect />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}