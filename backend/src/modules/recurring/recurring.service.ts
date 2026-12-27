import type { Recurring } from "@prisma/client";
import { prisma } from "../../prisma.js";
import { todayIn } from "../../utils/day.js";
import { nextChargeDate } from "./recurring.utils.js";

const HOUR = 60 * 60 * 1000;

interface AdvanceOptions {
  // Crear el movimiento de este cargo (false = saltarlo).
  post: boolean;
  // Solo si sigue siendo automatico: el usuario puede cambiarlo mientras corre la tarea.
  onlyAuto?: boolean;
}

// Pasa un recurrente a su siguiente fecha y, si toca, apunta el cargo. La fecha solo avanza si sigue siendo la que se
// leyo, y en la misma transaccion que el movimiento: dos peticiones (o dos servidores) a la vez nunca apuntan el mismo
// cargo dos veces. Devuelve el recurrente ya avanzado, o null si otro se adelanto.
export const advanceRecurring = (recurring: Recurring, { post, onlyAuto }: AdvanceOptions) =>
  prisma.$transaction(async (db) => {
    const { count } = await db.recurring.updateMany({
      where: {
        id: recurring.id,
        nextDate: recurring.nextDate,
        frequency: recurring.frequency,
        anchorDay: recurring.anchorDay,
        ...(onlyAuto && { autoPost: true }),
      },
      data: { nextDate: nextChargeDate(recurring.nextDate, recurring.frequency, recurring.anchorDay) },
    });
    if (count === 0) return null;

    // Releido con la fila ya bloqueada: si el importe se acaba de cambiar, se apunta el nuevo.
    const updated = await db.recurring.findUniqueOrThrow({ where: { id: recurring.id } });
    if (post) {
      await db.transaction.create({
        data: {
          userId: updated.userId,
          categoryId: updated.categoryId,
          type: "EXPENSE",
          amount: updated.amount,
          description: updated.name,
          // A mediodia, como los que apunta la app: es el mismo dia en la hora local y en UTC.
          occurredAt: new Date(recurring.nextDate.getTime() + 12 * HOUR),
        },
      });
    }
    return updated;
  });

// Apunta todos los cargos ya vencidos de un recurrente automatico (varios, si el servidor estuvo parado).
export const postDue = async (recurring: Recurring, today: Date = todayIn()): Promise<Recurring> => {
  let current = recurring;
  while (current.autoPost && current.nextDate <= today) {
    const next = await advanceRecurring(current, { post: true, onlyAuto: true });
    if (!next) break;
    current = next;
  }
  return current;
};

export const postAllDue = async (today: Date = todayIn()) => {
  const due = await prisma.recurring.findMany({ where: { autoPost: true, nextDate: { lte: today } } });
  for (const recurring of due) {
    try {
      await postDue(recurring, today);
    } catch (error) {
      // Uno que falla no deja sin apuntar a los demas; se reintenta en la siguiente pasada.
      console.error(`[recurrentes] no se pudo apuntar ${recurring.id}`, error);
    }
  }
};

// Una pasada al arrancar y otra cada hora. Si la base no responde (o aun no esta migrada) se reintenta a la siguiente.
export const startRecurringJob = () => {
  const run = () => postAllDue().catch((error) => console.error("[recurrentes] no se pudo comprobar", error));
  void run();
  setInterval(run, HOUR);
};
