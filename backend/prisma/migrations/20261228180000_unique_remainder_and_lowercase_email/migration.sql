-- Como mucho un grupo del sobrante por usuario. Si ya hubiera varios se queda el mas antiguo y el resto pasan a ser
-- grupos normales (no se borra ninguno ni sus lineas).
UPDATE "BudgetGroup" g SET "isRemainder" = false
WHERE g."isRemainder" AND EXISTS (
  SELECT 1 FROM "BudgetGroup" o
  WHERE o."userId" = g."userId" AND o."isRemainder" AND (o."createdAt", o."id") < (g."createdAt", g."id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BudgetGroup_userId_remainder_key" ON "BudgetGroup"("userId") WHERE "isRemainder";

-- Emails en minusculas, como los guarda ya el registro. Los que chocarian con otra cuenta se dejan como estan: siguen
-- pudiendo entrar escribiendo su email exacto.
UPDATE "User" u SET "email" = lower(u."email")
WHERE u."email" <> lower(u."email") AND NOT EXISTS (
  SELECT 1 FROM "User" o WHERE o."id" <> u."id" AND lower(o."email") = lower(u."email")
);
