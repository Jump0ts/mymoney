// Movimiento que se repite mucho y se apunta de un toque (privado de cada usuario). El tipo es el de su categoria.
export interface Favorite {
  id: string;
  categoryId: string;
  amount: string;
  // Vacia si no tiene: entonces se nombra por su categoria.
  description: string;
  createdAt: string;
}

export interface FavoriteInput {
  categoryId: string;
  amount: number;
  description: string;
}
