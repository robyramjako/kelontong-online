ALTER TABLE "orders" ADD COLUMN "request_hash" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payload_hash" text;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_request_hash_unique" UNIQUE("request_hash");