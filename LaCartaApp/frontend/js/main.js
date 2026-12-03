import { restaurantesPage, cargarRestaurantes } from "./pages/restaurantes/restaurantes.js";
import { detalleRestaurantePage } from "./pages/restaurantes/detalle.js";

const app = document.getElementById("app");

// Mostramos la página
app.replaceChildren(restaurantesPage());