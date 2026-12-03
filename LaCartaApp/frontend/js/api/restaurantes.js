export async function obtenerRestaurantes() {
    const response = await fetch("/api/restaurantes");

    if (!response.ok) {
        throw new Error("Error al obtener los restaurantes");
    }

    return await response.json();
}

export async function obtenerDetalleRestaurante(id) {
    const response = await fetch(`/api/restaurantes/${id}`);

    if (!response.ok) {
        throw new Error("Error al obtener el restaurante");
    }

    return await response.json();
}