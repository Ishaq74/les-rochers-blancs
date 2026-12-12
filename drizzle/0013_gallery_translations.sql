CREATE TABLE "gallery_image_translations" (
	"image_id" uuid NOT NULL,
	"locale" text NOT NULL,
	"alt_text" text,
	"caption" text,
	CONSTRAINT "gallery_image_translations_image_id_locale_pk" PRIMARY KEY("image_id","locale")
);
--> statement-breakpoint
ALTER TABLE "gallery_image_translations" ADD CONSTRAINT "gallery_image_translations_image_id_gallery_images_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."gallery_images"("id") ON DELETE cascade ON UPDATE no action;