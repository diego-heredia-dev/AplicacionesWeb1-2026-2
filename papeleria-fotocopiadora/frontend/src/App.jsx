import AuthPanel from './AuthPanel.jsx'
import './App.css'

function App() {
  const hostname = window.location.hostname
  const pathname = window.location.pathname

  const isAdminHost = hostname.startsWith('admin.')
  const isStoreHost = hostname.startsWith('tienda.')

  const isAdmin = isAdminHost || pathname.startsWith('/administracion')
  const isStore = isStoreHost || pathname.startsWith('/tienda')

  const title = isAdmin
    ? 'Administración'
    : isStore
      ? 'Tienda'
      : 'Papelería-Fotocopiadora Ticona'

  return (
    <main>
      <h1>{title}</h1>

      {isAdmin && (
        <p>Panel de administración de Papelería-Fotocopiadora Ticona.</p>
      )}

      {isStore && (
        <p>Panel de ventas de Papelería-Fotocopiadora Ticona.</p>
      )}

      {!isAdmin && !isStore && (
        <nav>
          <a href="/administracion">Administración</a>
          <a href="/tienda">Tienda</a>
        </nav>
      )}

      <AuthPanel />
    </main>
  )
}

export default App