ALTER TABLE "users" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "users" CASCADE;--> statement-breakpoint
ALTER TABLE "meals" DROP CONSTRAINT "meals_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "chat" ADD COLUMN "user_id" uuid NOT NULL;