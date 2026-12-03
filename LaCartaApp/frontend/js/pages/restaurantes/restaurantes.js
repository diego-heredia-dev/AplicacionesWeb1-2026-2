import { obtenerRestaurantes } from "../../api/restaurantes.js";

export function restaurantesPage() {
    const page = document.createElement("section");
    page.classList.add("restaurant-page");

    const title = document.createElement("h2");
    title.classList.add("restaurant-page__title");
    title.textContent = "Restaurantes";

    const refreshButton = document.createElement("button");
    refreshButton.classList.add("button", "button--primary");
    refreshButton.textContent = "Actualizar";

    const restaurantList = document.createElement("ul");
    restaurantList.classList.add("restaurant-list");

    page.append(title, refreshButton, restaurantList);

    refreshButton.addEventListener("click", () => {
        cargarRestaurantes(restaurantList);
    });

    cargarRestaurantes(restaurantList);

    return page;
}

export async function cargarRestaurantes(container) {
    try {
        container.textContent = "Cargando restaurantes...";

        const data = await obtenerRestaurantes();

        container.replaceChildren();

        if (data.restaurantes.length === 0) {
            const message = document.createElement("p");
            message.textContent = "No hay restaurantes registrados.";
            container.append(message);
            return;
        }

        data.restaurantes.forEach(restaurante => {
            const item = document.createElement("li");
            item.classList.add("restaurant-list__item");

            const name = document.createElement("strong");
            name.classList.add("restaurant-list__name");
            name.textContent = restaurante.nombre;

            const city = document.createElement("span");
            city.classList.add("restaurant-list__city");
            city.textContent = restaurante.ciudad;

            const dishes = document.createElement("span");
            dishes.classList.add("restaurant-list__dishes");
            dishes.textContent = `${restaurante.platos_count} platos`;

            item.append(name, city, dishes);
            container.append(item);
        });

    } catch (error) {
        console.error(error);
        container.textContent = "No se pudieron cargar los restaurantes.";
    }
}
