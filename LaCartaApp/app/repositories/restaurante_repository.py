from ..extensions import db
from ..models import Restaurante


class RestauranteRepository:

    def obtener_todos(self):
        return Restaurante.query.all()

    def obtener_por_id(self, restaurante_id):
        return db.session.get(Restaurante, restaurante_id)

    def guardar(self, restaurante):
        db.session.add(restaurante)

    def eliminar(self, restaurante):
        db.session.delete(restaurante)

    def commit(self):
        db.session.commit()

    def rollback(self):
        db.session.rollback()