import { Navigate } from "react-router-dom";
import { useAuth0 } from "@auth0/auth0-react";

export default function LoginPage() {
  const { isAuthenticated, isLoading, loginWithRedirect } = useAuth0();

  if (isLoading) {
    return <p>Comprobando sesión...</p>;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  function handleLogin() {
    loginWithRedirect({
      appState: {
        returnTo: "/"
      },
      authorizationParams: {
        prompt: "login"
      }
    });
  }

  return (
    <main>
      <h1>Sesión cerrada</h1>
      <p>Inicia sesión para acceder al sistema.</p>

      <button type="button" onClick={handleLogin}>
        Iniciar sesión
      </button>
    </main>
  );
}