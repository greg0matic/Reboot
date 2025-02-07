ALTER TABLE "message" ADD COLUMN "messageIndex" bigint NOT NULL;--> statement-breakpoint
ALTER TABLE "message" ADD CONSTRAINT "unique_message_index" UNIQUE("chat_id","messageIndex");