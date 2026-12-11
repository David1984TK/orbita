CREATE TABLE "circulos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"codigo" text NOT NULL,
	"nombre" text NOT NULL,
	"moneda" text DEFAULT 'pesos' NOT NULL,
	"cuota_centavos" bigint NOT NULL,
	"total_integrantes" smallint NOT NULL,
	"estado" text DEFAULT 'formando' NOT NULL,
	"creador_id" uuid NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"completado_en" timestamp with time zone,
	CONSTRAINT "circulos_codigo_unique" UNIQUE("codigo"),
	CONSTRAINT "circulos_integrantes_rango" CHECK ("circulos"."total_integrantes" between 5 and 15),
	CONSTRAINT "circulos_cuota_positiva" CHECK ("circulos"."cuota_centavos" > 0),
	CONSTRAINT "circulos_estado_valido" CHECK ("circulos"."estado" in ('formando', 'completo', 'cancelado')),
	CONSTRAINT "circulos_moneda_valida" CHECK ("circulos"."moneda" in ('pesos')),
	CONSTRAINT "circulos_nombre_largo" CHECK (char_length("circulos"."nombre") between 1 and 40)
);
--> statement-breakpoint
CREATE TABLE "codigos_de_verificacion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"correo" text NOT NULL,
	"codigo_hash" text NOT NULL,
	"intentos" smallint DEFAULT 0 NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"expira_en" timestamp with time zone NOT NULL,
	"usado_en" timestamp with time zone,
	"ip_hash" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cuentas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"correo" text,
	"nombre" text,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"ultimo_acceso" timestamp with time zone DEFAULT now() NOT NULL,
	"eliminada_en" timestamp with time zone,
	CONSTRAINT "cuentas_correo_unique" UNIQUE("correo"),
	CONSTRAINT "cuentas_correo_formato" CHECK ("cuentas"."correo" is null or ("cuentas"."correo" = lower("cuentas"."correo") and char_length("cuentas"."correo") <= 254 and "cuentas"."correo" ~ '^[^@[:space:],]+@[^@[:space:],]+[.][^@[:space:],]+$')),
	CONSTRAINT "cuentas_nombre_largo" CHECK ("cuentas"."nombre" is null or char_length("cuentas"."nombre") between 1 and 40)
);
--> statement-breakpoint
CREATE TABLE "eventos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cuenta_id" uuid,
	"tipo" text NOT NULL,
	"datos" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "integrantes" (
	"circulo_id" uuid NOT NULL,
	"cuenta_id" uuid NOT NULL,
	"unido_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "integrantes_circulo_id_cuenta_id_pk" PRIMARY KEY("circulo_id","cuenta_id")
);
--> statement-breakpoint
CREATE TABLE "preferencias_de_avisos" (
	"cuenta_id" uuid PRIMARY KEY NOT NULL,
	"recordatorio_aporte" boolean DEFAULT true NOT NULL,
	"cerca_mi_turno" boolean DEFAULT true NOT NULL,
	"atraso_del_grupo" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sesiones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cuenta_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"expira_en" timestamp with time zone NOT NULL,
	"revocada_en" timestamp with time zone,
	"agente" text,
	CONSTRAINT "sesiones_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "circulos" ADD CONSTRAINT "circulos_creador_id_cuentas_id_fk" FOREIGN KEY ("creador_id") REFERENCES "public"."cuentas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "eventos" ADD CONSTRAINT "eventos_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "public"."cuentas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "integrantes" ADD CONSTRAINT "integrantes_circulo_id_circulos_id_fk" FOREIGN KEY ("circulo_id") REFERENCES "public"."circulos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "integrantes" ADD CONSTRAINT "integrantes_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "public"."cuentas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preferencias_de_avisos" ADD CONSTRAINT "preferencias_de_avisos_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "public"."cuentas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "public"."cuentas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "circulos_creador_idx" ON "circulos" USING btree ("creador_id");--> statement-breakpoint
CREATE INDEX "codigos_correo_idx" ON "codigos_de_verificacion" USING btree ("correo","creado_en");--> statement-breakpoint
CREATE INDEX "codigos_ip_idx" ON "codigos_de_verificacion" USING btree ("ip_hash","creado_en");--> statement-breakpoint
CREATE INDEX "eventos_cuenta_idx" ON "eventos" USING btree ("cuenta_id","creado_en");--> statement-breakpoint
CREATE INDEX "integrantes_cuenta_idx" ON "integrantes" USING btree ("cuenta_id");--> statement-breakpoint
CREATE INDEX "sesiones_cuenta_idx" ON "sesiones" USING btree ("cuenta_id");