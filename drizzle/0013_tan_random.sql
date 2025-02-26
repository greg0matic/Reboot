CREATE TABLE "weigh" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"weight_kg" real NOT NULL
);
--> statement-breakpoint
ALTER TABLE "weigh" ENABLE ROW LEVEL SECURITY;