ALTER TABLE "dearbloom"."flowers" DROP CONSTRAINT "flower_species",
  ADD CONSTRAINT "flower_species" CHECK ("dearbloom"."flowers"."species" in ('Rose', 'Sunflower', 'Tulip', 'Sampaguita', 'Lavender', 'Daisy', 'Lily'));
