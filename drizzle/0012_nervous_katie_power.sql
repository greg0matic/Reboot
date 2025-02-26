ALTER TYPE "public"."mealType" ADD VALUE 'snackdessert';--> statement-breakpoint
ALTER TABLE "chat" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "consumed" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "message" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "meals" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "meals" CASCADE;