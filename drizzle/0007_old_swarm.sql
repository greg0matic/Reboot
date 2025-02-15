ALTER TABLE "consumed" DROP CONSTRAINT "consumed_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "consumed" DROP COLUMN "user_id";