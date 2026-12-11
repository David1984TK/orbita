CREATE TABLE "consentimientos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cuenta_id" uuid NOT NULL,
	"version" text NOT NULL,
	"aceptado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "consentimientos_cuenta_version" UNIQUE("cuenta_id","version")
);
--> statement-breakpoint
ALTER TABLE "consentimientos" ADD CONSTRAINT "consentimientos_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "public"."cuentas"("id") ON DELETE no action ON UPDATE no action;