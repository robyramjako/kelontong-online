ALTER TABLE "store_settings" ADD COLUMN "store_name" text DEFAULT 'Kelontong Online' NOT NULL;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "store_address" text;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "whatsapp_number" text;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "minimum_delivery" integer DEFAULT 50000 NOT NULL;--> statement-breakpoint
ALTER TABLE "store_settings" ADD CONSTRAINT "store_settings_minimum_delivery_nonnegative" CHECK ("store_settings"."minimum_delivery" >= 0);