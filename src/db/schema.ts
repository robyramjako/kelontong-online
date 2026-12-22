import {
  pgTable, pgEnum, uuid, text, integer, numeric, boolean,
  timestamp, jsonb, primaryKey, customType, check, index, uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { statusBuktiTransfer } from "../lib/pesanan";
import { MIN_ORDER_ANTAR } from "../lib/config";
import type { PengaturanSaatPesan } from "../lib/pengaturan-toko";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

export const orderType = pgEnum("order_type", ["antar", "ambil"]);
export const orderStatus = pgEnum("order_status", [
  "menunggu_pembayaran", "baru", "diproses", "diantar",
  "siap_diambil", "selesai", "dibatalkan",
]);
export const paymentMethod = pgEnum("payment_method", ["midtrans", "cod", "transfer_manual"]);
export const paymentStatus = pgEnum("payment_status", [
  "belum_dibayar", "menunggu_verifikasi", "lunas", "gagal", "kedaluwarsa",
]);
export const statusBuktiPembayaran = pgEnum("payment_proof_status", statusBuktiTransfer);
export const voucherType = pgEnum("voucher_type", ["persen", "nominal"]);

export const adminUsers = pgTable("admin_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const storeSettings = pgTable("store_settings", {
  id: integer("id").primaryKey().default(1),
  storeName: text("store_name").notNull().default("Kelontong Online"),
  storeAddress: text("store_address"),
  whatsappNumber: text("whatsapp_number"),
  minimumDelivery: integer("minimum_delivery").notNull().default(MIN_ORDER_ANTAR),
  openTime: text("open_time").notNull().default("07:00"),
  closeTime: text("close_time").notNull().default("21:00"),
  freeShippingThreshold: integer("free_shipping_threshold").notNull().default(150000),
  bankName: text("bank_name"),
  bankAccountNumber: text("bank_account_number"),
  bankAccountName: text("bank_account_name"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check("store_settings_singleton", sql`${t.id} = 1`),
  check("store_settings_minimum_delivery_nonnegative", sql`${t.minimumDelivery} >= 0`),
]);

export const deliveryZones = pgTable("delivery_zones", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  maxKm: numeric("max_km", { precision: 3, scale: 1 }).notNull(),
  fee: integer("fee").notNull(),
  areas: text("areas").array().notNull().default(sql`'{}'::text[]`),
});

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  unit: text("unit").notNull(), // kg | liter | butir | bungkus | pcs
  price: integer("price").notNull(),
  qtyStep: numeric("qty_step", { precision: 6, scale: 3 }).notNull().default("1"),
  stockQty: numeric("stock_qty", { precision: 10, scale: 3 }).notNull().default("0"),
  promoPrice: integer("promo_price"),
  promoStartsAt: timestamp("promo_starts_at", { withTimezone: true }),
  promoEndsAt: timestamp("promo_ends_at", { withTimezone: true }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bundles = pgTable("bundles", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  price: integer("price").notNull(),
  isActive: boolean("is_active").notNull().default(true),
});

export const bundleItems = pgTable("bundle_items", {
  bundleId: uuid("bundle_id").notNull().references(() => bundles.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id),
  qty: numeric("qty", { precision: 10, scale: 3 }).notNull(),
}, (t) => [primaryKey({ columns: [t.bundleId, t.productId] })]);

export const vouchers = pgTable("vouchers", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(), // disimpan huruf besar
  type: voucherType("type").notNull(),
  value: integer("value").notNull(),
  minPurchase: integer("min_purchase").notNull().default(0),
  quota: integer("quota").notNull(),
  usedCount: integer("used_count").notNull().default(0),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
});

export const customers = pgTable("customers", {
  id: uuid("id").primaryKey().defaultRandom(),
  firebaseUid: text("firebase_uid").unique(),
  legacyAccountId: uuid("legacy_account_id").unique(),
  email: text("email").notNull(),
  phone: text("phone").notNull().unique(),
  name: text("name").notNull(),
  zoneId: uuid("zone_id").references(() => deliveryZones.id),
  areaName: text("area_name"),
  address: text("address"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [check("customers_identity", sql`${t.firebaseUid} is not null or ${t.legacyAccountId} is not null`)]);

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderCode: text("order_code").notNull().unique(), // KLP-7K2M9Q
  publicToken: text("public_token").notNull().unique(),
  requestHash: text("request_hash").unique(),
  payloadHash: text("payload_hash"),
  type: orderType("type").notNull(),
  status: orderStatus("status").notNull(),
  paymentMethod: paymentMethod("payment_method").notNull(),
  paymentStatus: paymentStatus("payment_status").notNull().default("belum_dibayar"),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "restrict" }),
  customerFirebaseUid: text("customer_firebase_uid").references(() => customers.firebaseUid, { onDelete: "set null" }),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  zoneId: uuid("zone_id").references(() => deliveryZones.id),
  zoneName: text("zone_name"),
  areaName: text("area_name"),
  address: text("address"),
  subtotal: integer("subtotal").notNull(),
  voucherId: uuid("voucher_id").references(() => vouchers.id),
  voucherCode: text("voucher_code"),
  discount: integer("discount").notNull().default(0),
  shippingFee: integer("shipping_fee").notNull().default(0),
  total: integer("total").notNull(),
  snapToken: text("snap_token"),
  estimatedAt: timestamp("estimated_at", { withTimezone: true }),
  placedOutsideHours: boolean("placed_outside_hours").notNull().default(false),
  pengaturanSaatPesan: jsonb("settings_snapshot").$type<PengaturanSaatPesan>(),
  cancelReason: text("cancel_reason"),
  cancelledBy: text("cancelled_by"), // pembeli | admin | sistem
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (t) => [
  index("orders_customer_firebase_uid_idx").on(t.customerFirebaseUid),
  index("orders_customer_id_idx").on(t.customerId),
]);

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => products.id),
  bundleId: uuid("bundle_id").references(() => bundles.id),
  name: text("name").notNull(),
  unit: text("unit").notNull(), // "paket" untuk bundling
  qty: numeric("qty", { precision: 10, scale: 3 }).notNull(),
  unitPrice: integer("unit_price").notNull(),
  lineTotal: integer("line_total").notNull(),
  stockDeductions: jsonb("stock_deductions")
    .$type<{ productId: string; qty: string }[]>()
    .notNull(),
});

export const paymentProofs = pgTable("payment_proofs", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  contentType: text("content_type").notNull(), // image/jpeg | image/png | application/pdf
  data: bytea("data").notNull(),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
  reviewStatus: statusBuktiPembayaran("review_status").notNull().default("menunggu_verifikasi"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
}, (t) => [
  check("payment_proofs_content_type", sql`${t.contentType} in ('image/jpeg', 'image/png', 'application/pdf')`),
  index("payment_proofs_order_uploaded_idx").on(t.orderId, t.uploadedAt),
  uniqueIndex("payment_proofs_one_pending_per_order").on(t.orderId).where(sql`${t.reviewStatus} = 'menunggu_verifikasi'`),
  check("payment_proofs_max_bytes", sql`octet_length(${t.data}) <= 2097152`),
]);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(), // contoh: "alamat:203.0.113.10"
  count: integer("count").notNull().default(0),
  windowStartedAt: timestamp("window_started_at", { withTimezone: true }).notNull().defaultNow(),
});
