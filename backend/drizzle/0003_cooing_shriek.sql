CREATE TABLE "intentos_de_invitacion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tipo" text NOT NULL,
	"sujeto" text NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "intentos_invitacion_tipo_valido" CHECK ("intentos_de_invitacion"."tipo" in ('consulta', 'entrada'))
);
--> statement-breakpoint
CREATE INDEX "intentos_invitacion_sujeto_idx" ON "intentos_de_invitacion" USING btree ("tipo","sujeto","creado_en");