UPDATE "deals" SET "customer" = normalize("customer", NFC) WHERE "customer" IS NOT NFC NORMALIZED;--> statement-breakpoint
UPDATE "products" SET "name" = normalize("name", NFC) WHERE "name" IS NOT NFC NORMALIZED;--> statement-breakpoint
ALTER TABLE "deals" ADD CONSTRAINT "deals_customer" CHECK ("deals"."customer" is nfc normalized);--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_name" CHECK ("products"."name" is nfc normalized);
