from ..models import Restaurante

class RestauranteService:
    def __init__(self, repository):
        self.repository = repository

    def listar(self):
        return self.repository.obtener_todos()

    def obtener(self, restaurante_id):
        restaurante = self.repository.obtener_por_id(restaurante_id)

        if not restaurante:
            raise ValueError("Restaurante no encontrado")

        return restaurante

    def crear(self, datos):
        if not datos.get("nombre") or not datos.get("ciudad"):
            raise ValueError("El nombre y la ciudad son obligatorios")

        restaurante = Restaurante(
            nombre=datos["nombre"],
            ciudad=datos["ciudad"],
            direccion=datos.get("direccion") or None,
            telefono=datos.get("telefono") or None
        )

        try:
            self.repository.guardar(restaurante)
            self.repository.commit()
            return restaurante
        except Exception:
            self.repository.rollback()
            raise

    def eliminar(self, restaurante_id):
        restaurante = self.obtener(restaurante_id)

        try:
            self.repository.eliminar(restaurante)
            self.repository.commit()
        except Exception:
            self.repository.rollback()
            raise