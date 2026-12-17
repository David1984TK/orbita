CREATE TABLE "entregas_de_prueba" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cuenta_id" uuid NOT NULL,
	"pesos" integer NOT NULL,
	"hash_de_red" text,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "retos_de_direccion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cuenta_id" uuid NOT NULL,
	"nonce" text NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"expira_en" timestamp with time zone NOT NULL,
	"usado_en" timestamp with time zone,
	CONSTRAINT "retos_de_direccion_nonce_unique" UNIQUE("nonce")
);
--> statement-breakpoint
ALTER TABLE "circulos" ADD COLUMN "circulo_en_red" integer;--> statement-breakpoint
ALTER TABLE "circulos" ADD COLUMN "red" text;--> statement-breakpoint
ALTER TABLE "cuentas" ADD COLUMN "direccion_stellar" text;--> statement-breakpoint
ALTER TABLE "entregas_de_prueba" ADD CONSTRAINT "entregas_de_prueba_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "public"."cuentas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "retos_de_direccion" ADD CONSTRAINT "retos_de_direccion_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "public"."cuentas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "entregas_cuenta_idx" ON "entregas_de_prueba" USING btree ("cuenta_id","creada_en");--> statement-breakpoint
CREATE INDEX "retos_cuenta_idx" ON "retos_de_direccion" USING btree ("cuenta_id","creado_en");--> statement-breakpoint
CREATE UNIQUE INDEX "circulos_red_id_unico" ON "circulos" USING btree ("red","circulo_en_red");--> statement-breakpoint
ALTER TABLE "cuentas" ADD CONSTRAINT "cuentas_direccion_stellar_unique" UNIQUE("direccion_stellar");--> statement-breakpoint
ALTER TABLE "circulos" ADD CONSTRAINT "circulos_red_valida" CHECK ("circulos"."red" is null or "circulos"."red" in ('testnet'));--> statement-breakpoint
ALTER TABLE "circulos" ADD CONSTRAINT "circulos_red_completa" CHECK (("circulos"."circulo_en_red" is null) = ("circulos"."red" is null));--> statement-breakpoint
ALTER TABLE "circulos" ADD CONSTRAINT "circulos_en_red_positivo" CHECK ("circulos"."circulo_en_red" is null or "circulos"."circulo_en_red" >= 0);--> statement-breakpoint
ALTER TABLE "cuentas" ADD CONSTRAINT "cuentas_direccion_formato" CHECK ("cuentas"."direccion_stellar" is null or "cuentas"."direccion_stellar" ~ '^[GC][A-Z2-7]{55}$');