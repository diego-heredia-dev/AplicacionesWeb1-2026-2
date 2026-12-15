import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth0 } from "@auth0/auth0-react";
import { useEffect, useState } from "react";
import ProtectedRoute from "../../auth/ProtectedRoute";
import { PERMISSIONS } from "../../auth/permissions";

function PlaceholderPage({ title }) {
  return <main><h1>{title}</h1></main>;
}

function UnauthorizedPage() {
  return <PlaceholderPage title="No tienes permisos para acceder a esta página." />;
}

function LoadingPage() {
  return <PlaceholderPage title="Cargando..." />;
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
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.PRODUCTS_CREATE]} />}>
        <Route
          path="/administracion/productos"
          element={<PlaceholderPage title="Administración - Productos" />}
        />
      </Route>

      <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.SALES_READ]} />}>
        <Route
          path="/administracion/ventas"
          element={<PlaceholderPage title="Administración - Ventas" />}
        />
      </Route>

      <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.INVENTORY_HISTORY_READ]} />}>
        <Route
          path="/administracion/historial"
          element={<PlaceholderPage title="Administración - Historial" />}
        />
      </Route>

      <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.PRODUCTS_READ]} />}>
        <Route
          path="/tienda"
          element={<PlaceholderPage title="Tienda - Catálogo y ventas" />}
        />
      </Route>

      <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.METRICS_READ]} />}>
        <Route
          path="/tienda/metricas"
          element={<PlaceholderPage title="Tienda - Métricas" />}
        />
      </Route>

      <Route path="/" element={<HomeRedirect />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}