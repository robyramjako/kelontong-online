ALTER TABLE "customers" ALTER COLUMN "firebase_uid" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "legacy_account_id" uuid;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "customer_id" uuid;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "settings_snapshot" jsonb;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "orders_customer_id_idx" ON "orders" USING btree ("customer_id");--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_legacy_account_id_unique" UNIQUE("legacy_account_id");--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_identity" CHECK ("customers"."firebase_uid" is not null or "customers"."legacy_account_id" is not null);