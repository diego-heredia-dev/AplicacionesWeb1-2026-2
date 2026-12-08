import './App.css'

function App() {
  const hostname = window.location.hostname
  const pathname = window.location.pathname

  const isAdminHost = hostname.startsWith('admin.')
  const isStoreHost = hostname.startsWith('tienda.')

  const isAdmin = isAdminHost || pathname.startsWith('/administracion')
  const isStore = isStoreHost || pathname.startsWith('/tienda')

  if (isAdmin) {
    return (
      <main>
        <h1>Administración</h1>
        <p>Panel de administración de Papelería-Fotocopiadora Ticona.</p>
      </main>
    )
  }

  if (isStore) {
    return (
      <main>
        <h1>Tienda</h1>
        <p>Panel de ventas de Papelería-Fotocopiadora Ticona.</p>
      </main>
    )
  }

  return (
    <main>
      <h1>Papelería-Fotocopiadora Ticona</h1>
      <p>Selecciona una interfaz:</p>
      <nav>
        <a href="/administracion">Administración</a>
        <a href="/tienda">Tienda</a>
      </nav>
    </main>
  )
}

export default App