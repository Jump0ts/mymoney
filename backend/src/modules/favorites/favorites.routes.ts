import { Router } from "express";
import { prisma } from "../../prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { badRequest, notFound } from "../../utils/errors.js";
import { createFavoriteSchema, MAX_FAVORITES } from "./favorites.schema.js";

export const favoritesRouter = Router();
favoritesRouter.use(requireAuth);

const select = { id: true, categoryId: true, amount: true, description: true, createdAt: true };

// Los favoritos del usuario, del mas antiguo al mas nuevo: cada uno se queda siempre en el mismo sitio.
favoritesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.auth!.userId },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select,
    });
    res.json({ favorites });
  }),
);

// Guardar es idempotente: si ya habia uno igual, devuelve ese.
favoritesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const body = createFavoriteSchema.parse(req.body);
    const userId = req.auth!.userId;

    const category = await prisma.category.findFirst({ where: { id: body.categoryId, userId } });
    if (!category) throw notFound("Categoría no encontrada");

    const where = { userId_categoryId_amount_description: { userId, ...body } };
    const existing = await prisma.favorite.findUnique({ where, select });
    if (existing) {
      res.json({ favorite: existing });
      return;
    }

    const count = await prisma.favorite.count({ where: { userId } });
    if (count >= MAX_FAVORITES) {
      throw badRequest(`Ya tienes ${MAX_FAVORITES} favoritos: quita alguno para guardar otro`);
    }

    // skipDuplicates y no upsert: dos peticiones iguales a la vez acaban en uno solo, y el upsert puede fallar en la segunda.
    await prisma.favorite.createMany({ data: [{ userId, ...body }], skipDuplicates: true });
    const favorite = await prisma.favorite.findUniqueOrThrow({ where, select });
    res.status(201).json({ favorite });
  }),
);

favoritesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const favorite = await prisma.favorite.findFirst({ where: { id: req.params.id, userId: req.auth!.userId } });
    if (!favorite) throw notFound("Favorito no encontrado");

    await prisma.favorite.delete({ where: { id: favorite.id } });
    res.status(204).send();
  }),
);
