import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { todayIn } from "../../utils/day.js";
import { badRequest, notFound } from "../../utils/errors.js";
import { MAX_ACCOUNTS, createAccountSchema, transferSchema, updateAccountSchema } from "./accounts.schema.js";
import { assertBankAccount, findAccount, listAccounts, transferMoney, undoTransfer, withBalances } from "./accounts.service.js";
import { firstPayment } from "./accounts.utils.js";

export const accountsRouter = Router();
accountsRouter.use(requireAuth);

const GOAL_ONLY_POT = "Solo un apartado tiene objetivo";

accountsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json(await listAccounts(req.auth!.userId));
  }),
);

accountsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { balance, parentId, card, ...body } = createAccountSchema.parse(req.body);
    const userId = req.auth!.userId;
    if (!parentId && (body.goalAmount || body.goalDate)) throw badRequest(GOAL_ONLY_POT);
    if (parentId && balance < 0) throw badRequest("Un apartado no puede empezar en negativo");

    if (parentId && card) throw badRequest("Una tarjeta no va dentro de una cuenta");

    const id = await withBalances(userId, async (db, balances) => {
      if (balances.size >= MAX_ACCOUNTS) throw badRequest(`Como mucho ${MAX_ACCOUNTS} cuentas y apartados`);
      if (parentId) await assertBankAccount(db, userId, parentId);
      if (card) await assertBankAccount(db, userId, card.payFromId);
      const account = await db.account.create({
        data: {
          ...body,
          ...card,
          ...(card && { nextPayment: firstPayment(card.payDay, todayIn()) }),
          userId,
          parentId,
          balanceDate: todayIn(),
          openingBalance: parentId ? 0 : balance,
        },
      });
      // Lo que ya tiene el apartado estaba contado en el saldo de su cuenta: sale de ella.
      if (parentId && balance > 0) await transferMoney(db, balances, { userId, fromId: parentId, toId: account.id, amount: balance });
      return account.id;
    });
    res.status(201).json({ id });
  }),
);

accountsRouter.post(
  "/transfers",
  asyncHandler(async (req, res) => {
    const body = transferSchema.parse(req.body);
    const userId = req.auth!.userId;
    const { id } = await withBalances(userId, (db, balances) => transferMoney(db, balances, { userId, ...body }));
    res.status(201).json({ id });
  }),
);

// Deshace un traspaso mal apuntado: los dos saldos vuelven a como estaban.
accountsRouter.delete(
  "/transfers/:id",
  asyncHandler(async (req, res) => {
    if (!(await undoTransfer(req.auth!.userId, { id: req.params.id }))) throw notFound("Traspaso no encontrado");
    res.status(204).send();
  }),
);

accountsRouter.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const { balance, isMain, isPayment, card, ...body } = updateAccountSchema.parse(req.body);
    const userId = req.auth!.userId;
    await withBalances(userId, async (db, balances) => {
      const account = await findAccount(db, userId, req.params.id);
      if (!account.parentId && (body.goalAmount || body.goalDate)) throw badRequest(GOAL_ONLY_POT);
      if ((account.parentId || account.payDay) && isMain) throw badRequest("La principal tiene que ser una cuenta");
      if (account.parentId && isPayment) throw badRequest("Un pago sale de una cuenta o una tarjeta, no de un apartado");
      if (card && !account.payDay) throw badRequest("Una cuenta no se convierte en tarjeta: crea la tarjeta aparte");
      if (card) await assertBankAccount(db, userId, card.payFromId);
      await db.account.update({
        where: { id: account.id },
        data: {
          ...body,
          ...card,
          ...(card && card.payDay !== account.payDay && { nextPayment: firstPayment(card.payDay, todayIn()) }),
          // Cuadrar: se mueve el saldo de partida lo que falte, sin inventar un gasto ni un ingreso.
          ...(balance !== undefined && {
            openingBalance: account.openingBalance.plus(balance).minus(balances.get(account.id)!),
            balanceDate: todayIn(),
          }),
        },
      });
      if (isMain) await db.user.update({ where: { id: userId }, data: { mainAccountId: account.id } });
      if (isPayment) await db.user.update({ where: { id: userId }, data: { paymentAccountId: account.id } });
    });
    res.status(204).send();
  }),
);

// Los movimientos se quedan, sin cuenta. El dinero de un apartado vuelve a su cuenta; una cuenta se lleva sus apartados.
accountsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const userId = req.auth!.userId;
    await withBalances(userId, async (db, balances) => {
      const { id, parentId } = await findAccount(db, userId, req.params.id);
      if (parentId) {
        await db.account.update({ where: { id: parentId }, data: { openingBalance: { increment: balances.get(id)! } } });
      }
      await db.account.delete({ where: { id } });
      // El que paga una linea del presupuesto se queda: es el importe real de ese mes.
      await db.transfer.deleteMany({ where: { userId, fromId: null, toId: null, budgetEntryId: null } });
    });
    res.status(204).send();
  }),
);
