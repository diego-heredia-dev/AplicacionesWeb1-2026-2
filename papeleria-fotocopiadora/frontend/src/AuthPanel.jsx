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
  const [tokenPayload, setTokenPayload] = useState(null)

    const startSession = async () => {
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

  const closeSession = () => {
    logout({
      logoutParams: {
        returnTo: window.location.origin,
      },
    })
  }

  const getAccessToken = async () => {
    setTokenMessage('')
    setErrorMessage('')
    setTokenPayload(null)

    try {
      const token = await getAccessTokenSilently({
        authorizationParams: {
          audience: import.meta.env.VITE_AUTH0_AUDIENCE,
        },
      })

      if (!token) {
        throw new Error('Auth0 did not return an Access Token.')
      }

      const payload = token.split('.')[1]
      const decodedPayload = JSON.parse(
        atob(payload.replace(/-/g, '+').replace(/_/g, '/')),
      )

      setTokenPayload(decodedPayload)
      setTokenMessage('Access Token obtained successfully.')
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

          <button type="button" onClick={startSession}>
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
            <button type="button" onClick={getAccessToken}>
              Obtener Access Token
            </button>

            <button type="button" onClick={closeSession}>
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

      {tokenPayload && (
        <pre>
          {JSON.stringify(tokenPayload, null, 2)}
        </pre>
      )}
    </section>
  )
}

export default AuthPanel