CREATE TYPE "public"."payment_proof_status" AS ENUM('menunggu_verifikasi', 'diterima', 'ditolak', 'dibatalkan');--> statement-breakpoint
ALTER TABLE "payment_proofs" DROP CONSTRAINT "payment_proofs_order_id_unique";--> statement-breakpoint
ALTER TABLE "payment_proofs" DROP CONSTRAINT "payment_proofs_content_type";--> statement-breakpoint
ALTER TABLE "payment_proofs" ADD COLUMN "review_status" "payment_proof_status" DEFAULT 'menunggu_verifikasi' NOT NULL;--> statement-breakpoint
ALTER TABLE "payment_proofs" ADD COLUMN "reviewed_at" timestamp with time zone;--> statement-breakpoint
UPDATE "payment_proofs" AS p
SET "review_status" = CASE
  WHEN o."status" = 'dibatalkan' THEN 'dibatalkan'::"payment_proof_status"
  WHEN o."payment_status" = 'lunas' THEN 'diterima'::"payment_proof_status"
  WHEN o."payment_status" = 'menunggu_verifikasi' THEN 'menunggu_verifikasi'::"payment_proof_status"
  ELSE 'ditolak'::"payment_proof_status"
END
FROM "orders" AS o
WHERE o."id" = p."order_id";--> statement-breakpoint
CREATE INDEX "payment_proofs_order_uploaded_idx" ON "payment_proofs" USING btree ("order_id","uploaded_at");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_proofs_one_pending_per_order" ON "payment_proofs" USING btree ("order_id") WHERE "payment_proofs"."review_status" = 'menunggu_verifikasi';--> statement-breakpoint
ALTER TABLE "payment_proofs" ADD CONSTRAINT "payment_proofs_content_type" CHECK ("payment_proofs"."content_type" in ('image/jpeg', 'image/png', 'application/pdf'));