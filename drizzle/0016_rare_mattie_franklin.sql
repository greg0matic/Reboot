CREATE TABLE "memory" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"memory" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "memory" ENABLE ROW LEVEL SECURITY;