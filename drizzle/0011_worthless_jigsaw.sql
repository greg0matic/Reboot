CREATE TYPE "public"."mealType" AS ENUM('breakfast', 'lunch', 'dinner');--> statement-breakpoint
ALTER TABLE "consumed" ADD COLUMN "meal_type" "mealType" NOT NULL;--> statement-breakpoint
ALTER TABLE "consumed" ADD COLUMN "meal_name" text NOT NULL;--> statement-breakpoint
ALTER TABLE "consumed" ADD COLUMN "calories" real NOT NULL;--> statement-breakpoint
ALTER TABLE "consumed" ADD COLUMN "fat_g" real NOT NULL;--> statement-breakpoint
ALTER TABLE "consumed" ADD COLUMN "protein_g" real NOT NULL;--> statement-breakpoint
ALTER TABLE "consumed" ADD COLUMN "carbs_g" real NOT NULL;