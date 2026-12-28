ALTER TABLE "dearbloom"."gardens" DROP CONSTRAINT "keeper_hair",
  DROP CONSTRAINT "keeper_outfit",
  ADD CONSTRAINT "keeper_hair" CHECK ("dearbloom"."gardens"."hair" in ('Crop', 'Bob', 'Bun', 'Braids', 'Curls', 'Pigtails', 'Quiff', 'Fade', 'Waves', 'Ponytail')),
  ADD CONSTRAINT "keeper_outfit" CHECK ("dearbloom"."gardens"."outfit" in ('Overalls', 'Tunic', 'Barong', 'Sundress', 'Cardigan', 'Sailor', 'Poncho', 'Vest', 'Jacket', 'Terno', 'Pinafore'));
