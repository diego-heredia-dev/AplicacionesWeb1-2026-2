import { obtenerDetalleRestaurante } from "../../api/restaurantes.js";

export async function detalleRestaurantePage(id) {
    const page = document.createElement("section");
    page.classList.add("restaurant-detail");

    try {
        const data = await obtenerDetalleRestaurante(id);
        const restaurante = data.restaurante;

        // Información del restaurante
        const title = document.createElement("h2");
        title.classList.add("restaurant-detail__title");
        title.textContent = restaurante.nombre;

        const city = document.createElement("p");
        city.textContent = `Ciudad: ${restaurante.ciudad}`;

        page.append(title, city);

        if (restaurante.direccion) {
            const address = document.createElement("p");
            address.textContent = `Dirección: ${restaurante.direccion}`;
            page.append(address);
        }

        if (restaurante.telefono) {
            const phone = document.createElement("p");
            phone.textContent = `Teléfono: ${restaurante.telefono}`;
            page.append(phone);
        }

        // Lista de platos
        const dishesTitle = document.createElement("h3");
        dishesTitle.textContent = "Platos";

        const dishesList = document.createElement("ul");
        dishesList.classList.add("restaurant-detail__dishes");

        if (restaurante.platos.length === 0) {
            const message = document.createElement("p");
            message.textContent = "No hay platos registrados.";
            page.append(dishesTitle, message);
        } else {
            restaurante.platos.forEach(plato => {
                const item = document.createElement("li");
                item.classList.add("restaurant-detail__dish");

                const name = document.createElement("strong");
                name.textContent = plato.nombre;

                const price = document.createElement("span");
                price.textContent = `Bs ${plato.precio}`;

                const availability = document.createElement("span");
                availability.textContent = plato.disponible
                    ? "Disponible"
                    : "No disponible";

                item.append(name, price, availability);
                dishesList.append(item);
            });

            page.append(dishesTitle, dishesList);
        }

    } catch (error) {
        console.error(error);
        page.textContent = "No se pudo cargar el restaurante.";
    }

    return page;
}