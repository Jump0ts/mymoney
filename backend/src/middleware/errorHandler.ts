import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ZodError, flattenError } from "zod";
import { AppError } from "../utils/errors.js";

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (err instanceof ZodError) {
    res.status(400).json({ error: "Petición inválida", details: flattenError(err) });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  // Dos peticiones iguales a la vez: ambas pasan la comprobacion previa y la base de datos rechaza la segunda.
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    res.status(409).json({ error: "Ya existe un elemento con esos datos" });
    return;
  }

  // Errores de Express al leer la peticion (JSON mal formado, cuerpo demasiado grande...): traen su propio 4xx.
  const status = (err as { status?: unknown } | null)?.status;
  if (typeof status === "number" && status >= 400 && status < 500) {
    res.status(status).json({ error: "Petición inválida" });
    return;
  }

  console.error(err);
  res.status(500).json({ error: "Error interno del servidor" });
};
