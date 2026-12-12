import { useState } from 'react'
import { useAuth0 } from '@auth0/auth0-react'
import './AuthPanel.css'

function AuthPanel() {
  const {
    isLoading,
    isAuthenticated,
    user,
    loginWithRedirect,
    logout,
    getAccessTokenSilently,
  } = useAuth0()

  const [tokenMessage, setTokenMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

    const iniciarSesion = async () => {
        console.log('Botón de inicio de sesión pulsado')

        try {
            console.log('Iniciando redirección a Auth0')

            await loginWithRedirect({
                appState: {
                    returnTo: window.location.pathname,
                },
            })

            console.log('Solicitud de redirección completada')
        } catch (error) {
            console.error('Error al iniciar sesión:', error)
            setErrorMessage(error.message)
        }
    }

  const cerrarSesion = () => {
    logout({
      logoutParams: {
        returnTo: window.location.origin,
      },
    })
  }

  const obtenerToken = async () => {
    setTokenMessage('')
    setErrorMessage('')

    try {
      const token = await getAccessTokenSilently({
        authorizationParams: {
          audience: import.meta.env.VITE_AUTH0_AUDIENCE,
        },
      })

      if (!token) {
        throw new Error('Auth0 no devolvió un Access Token.')
      }

      const response = await fetch('/metrics/auth-test', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Error al validar el token.')
      }

      setTokenMessage(
        `${data.mensaje} Usuario: ${data.usuario}`,
      )
    } catch (error) {
      setErrorMessage(error.message)
    }
  }

  if (isLoading) {
    return <p>Comprobando autenticación...</p>
  }

  return (
    <section className="auth-panel">
      <h2>Prueba de autenticación - ISS-07</h2>

      {!isAuthenticated ? (
        <>
          <p>No has iniciado sesión.</p>

          <button type="button" onClick={iniciarSesion}>
            Iniciar sesión con Auth0
          </button>
        </>
      ) : (
        <>
          <p>Autenticación exitosa.</p>

          <p><strong>Nombre:</strong> {user?.name}</p>
          <p><strong>Email:</strong> {user?.email}</p>
          <p><strong>Identidad:</strong> {user?.sub}</p>

          <div className="auth-panel__actions">
            <button type="button" onClick={obtenerToken}>
              Obtener Access Token
            </button>

            <button type="button" onClick={cerrarSesion}>
              Cerrar sesión
            </button>
          </div>
        </>
      )}

      {tokenMessage && (
        <p className="auth-panel__success">{tokenMessage}</p>
      )}

      {errorMessage && (
        <p className="auth-panel__error">{errorMessage}</p>
      )}
    </section>
  )
}

export default AuthPanel