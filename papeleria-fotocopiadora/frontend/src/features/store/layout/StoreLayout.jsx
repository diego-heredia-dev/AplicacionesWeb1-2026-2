import { Outlet } from "react-router-dom";
import LogoutButton from "../../../auth/LogoutButton";
import "./StoreLayout.css";

export default function StoreLayout() {
  return (
    <div className="store-layout">
      <header className="store-layout__header">
        <h1 className="store-layout__title">
          Papelería-Fotocopiadora Ticona
        </h1>

        <div className="store-layout__actions">
          <span className="store-layout__label">Tienda</span>
          <LogoutButton />
        </div>
      </header>

      <main className="store-layout__content">
        <Outlet />
      </main>
    </div>
  );
}