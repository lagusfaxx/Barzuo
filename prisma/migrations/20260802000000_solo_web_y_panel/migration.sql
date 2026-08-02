-- Se elimina el módulo de POS y comandas: el sistema queda como web pública
-- más panel de contenidos.
--
-- El enum Role se reduce a ADMIN | EDITOR, así que primero hay que reubicar a
-- los usuarios existentes usando SÓLO valores que existan en ambos enums
-- (si no, falla el cast del enum más abajo):
--
--   · WAITER / KITCHEN / BAR eran exclusivos del POS y ya no tienen función:
--     se eliminan junto con sus sesiones. No se los convierte en editores
--     porque eso les daría acceso al panel que nunca tuvieron.
--   · MANAGER pasa a ADMIN, que es el único valor común que conserva su
--     acceso a los contenidos. Queda con más permisos de los que tenía
--     (gestión de usuarios); si no corresponde, bajalo a EDITOR desde el
--     panel después de desplegar.

DELETE FROM "User" WHERE "role" IN ('WAITER', 'KITCHEN', 'BAR');
UPDATE "User" SET "role" = 'ADMIN' WHERE "role" = 'MANAGER';

-- AlterEnum
BEGIN;
CREATE TYPE "Role_new" AS ENUM ('ADMIN', 'EDITOR');
ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "Role_old";
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'EDITOR';
COMMIT;

-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_closedById_fkey";

-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_tableId_fkey";

-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_waiterId_fkey";

-- DropForeignKey
ALTER TABLE "OrderEvent" DROP CONSTRAINT "OrderEvent_orderId_fkey";

-- DropForeignKey
ALTER TABLE "OrderEvent" DROP CONSTRAINT "OrderEvent_userId_fkey";

-- DropForeignKey
ALTER TABLE "OrderItem" DROP CONSTRAINT "OrderItem_orderId_fkey";

-- DropForeignKey
ALTER TABLE "OrderItem" DROP CONSTRAINT "OrderItem_productId_fkey";

-- DropForeignKey
ALTER TABLE "OrderItem" DROP CONSTRAINT "OrderItem_ticketId_fkey";

-- DropForeignKey
ALTER TABLE "Table" DROP CONSTRAINT "Table_waiterId_fkey";

-- DropForeignKey
ALTER TABLE "Table" DROP CONSTRAINT "Table_zoneId_fkey";

-- DropForeignKey
ALTER TABLE "Ticket" DROP CONSTRAINT "Ticket_orderId_fkey";

-- AlterTable
ALTER TABLE "MenuCategory" DROP COLUMN "station";

-- AlterTable
ALTER TABLE "MenuProduct" DROP COLUMN "prepMinutes",
DROP COLUMN "station";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "pinHash",
ALTER COLUMN "role" SET DEFAULT 'EDITOR';

-- DropTable
DROP TABLE "Order";

-- DropTable
DROP TABLE "OrderEvent";

-- DropTable
DROP TABLE "OrderItem";

-- DropTable
DROP TABLE "Table";

-- DropTable
DROP TABLE "Ticket";

-- DropTable
DROP TABLE "Zone";

-- DropEnum
DROP TYPE "OrderItemStatus";

-- DropEnum
DROP TYPE "OrderStatus";

-- DropEnum
DROP TYPE "PaymentMethod";

-- DropEnum
DROP TYPE "Station";

-- DropEnum
DROP TYPE "TableStatus";

-- DropEnum
DROP TYPE "TicketStatus";

