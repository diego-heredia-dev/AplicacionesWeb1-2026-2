import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth0 } from "@auth0/auth0-react";

function getTokenPermissions(token) {
  const payload = token.split(".")[1];
  const decodedPayload = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));

  return decodedPayload.permissions ?? [];
}

export default function ProtectedRoute({ requiredPermissions = [] }) {
  const {
    isAuthenticated,
    isLoading,
    getAccessTokenSilently,
    loginWithRedirect
  } = useAuth0();

  const location = useLocation();

  const [permissions, setPermissions] = useState([]);
  const [isCheckingPermissions, setIsCheckingPermissions] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      loginWithRedirect({
        appState: { returnTo: location.pathname }
      });
      return;
    }

    let isMounted = true;

    async function loadPermissions() {
      try {
        const token = await getAccessTokenSilently();
        const tokenPermissions = getTokenPermissions(token);

        if (isMounted) {
          setPermissions(tokenPermissions);
          setIsCheckingPermissions(false);
        }
      } catch {
        if (isMounted) {
          setError("No se pudieron verificar los permisos del usuario.");
          setIsCheckingPermissions(false);
        }
      }
    }

    loadPermissions();

    return () => {
      isMounted = false;
    };
  }, [
    isLoading,
    isAuthenticated,
    getAccessTokenSilently,
    loginWithRedirect,
    location.pathname
  ]);

  if (isLoading || isCheckingPermissions) {
    return <p>Cargando...</p>;
  }

  if (!isAuthenticated) {
    return <p>Redirigiendo al inicio de sesión...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  const hasPermission = requiredPermissions.every(permission =>
    permissions.includes(permission)
  );

  if (!hasPermission) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}