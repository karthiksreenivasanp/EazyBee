-- Store catalogue and achievements. Every item has a use; nothing educational is behind a purchase.
insert into public.store_items (id, name, kind, slot, price, description, art, payload, sort) values
 ('life_1', 'Heart refill', 'life', null, 10, 'Get 1 heart back now (hearts also refill every 30 minutes, or by doing a Recall session).', 'heart', '{}', 1),
 ('lives_full', 'Full hearts', 'lives_full', null, 35, 'Fill all 5 hearts.', 'heart', '{}', 2),
 ('hints_3', 'Hint pack', 'hints', null, 15, '3 extra hints for quizzes and Boss Hives (you always get 2 free hints per quiz).', 'bulb', '{"n":3}', 3),
 ('shield', 'Streak shield', 'shield', null, 25, 'Keeps your streak safe if you miss one day. Hold up to 2.', 'shield', '{}', 4),
 ('hat_party', 'Party hat', 'costume', 'head', 20, 'A striped party hat for your bee.', 'hat_party', '{}', 10),
 ('hat_crown', 'Royal crown', 'costume', 'head', 45, 'For champions of the hive.', 'hat_crown', '{}', 11),
 ('hat_wizard', 'Wizard hat', 'costume', 'head', 30, 'A starry hat for science wizards.', 'hat_wizard', '{}', 12),
 ('hat_flower', 'Flower crown', 'costume', 'head', 20, 'Fresh flowers from the meadow.', 'hat_flower', '{}', 13),
 ('face_shades', 'Star shades', 'costume', 'face', 25, 'Cool star-shaped glasses.', 'face_shades', '{}', 14),
 ('neck_bow', 'Bow tie', 'costume', 'neck', 15, 'A smart red bow tie.', 'neck_bow', '{}', 15),
 ('neck_scarf', 'Cosy scarf', 'costume', 'neck', 20, 'A warm striped scarf.', 'neck_scarf', '{}', 16),
 ('back_cape', 'Hero cape', 'costume', 'back', 35, 'A flowing hero cape.', 'back_cape', '{}', 17),
 ('game_night', 'Night run', 'game', 'game', 30, 'Play the Bee Run game under the stars.', 'moon', '{"theme":"night"}', 20),
 ('game_snow', 'Snow run', 'game', 'game', 30, 'Play the Bee Run game in the snow.', 'ice', '{"theme":"snow"}', 21)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, slot = excluded.slot, price = excluded.price, description = excluded.description, art = excluded.art, payload = excluded.payload, sort = excluded.sort;

insert into public.achievements (id, name, description, art, reward, sort) values
 ('first_lesson', 'First buzz', 'Finish your first lesson quiz.', 'star', 5, 1),
 ('five_lessons', 'Busy bee', 'Finish 5 lesson quizzes.', 'honey', 15, 2),
 ('perfect_quiz', 'Perfect hive', 'Get 3 stars on a quiz.', 'crown', 10, 3),
 ('first_boss', 'Boss beater', 'Pass a Boss Hive.', 'crown', 20, 4),
 ('streak_3', 'Warm wings', 'Learn 3 days in a row.', 'flame', 10, 5),
 ('streak_7', 'Steady flyer', 'Learn 7 days in a row.', 'flame', 25, 6),
 ('recall_20', 'Memory keeper', 'Answer 20 Recall cards.', 'brain', 10, 7),
 ('voice_10', 'Loud and clear', 'Answer 10 questions with your voice.', 'mic', 10, 8),
 ('assign_5', 'Puzzle pro', 'Pass 5 drag-and-drop assignments.', 'hand', 15, 9),
 ('curious_5', 'Curious mind', 'Ask the mentor 5 doubts.', 'chat', 10, 10),
 ('term_1', 'Term 1 champ', 'Pass the Term 1 test.', 'crown', 30, 11),
 ('mastery_10', 'Deep roots', 'Master 10 concepts.', 'tree', 25, 12)
on conflict (id) do update set name = excluded.name, description = excluded.description, art = excluded.art, reward = excluded.reward, sort = excluded.sort;

insert into public.subjects (id, name, sort) values ('sci6', 'Science · Class 6 (NCERT Curiosity)', 1) on conflict (id) do nothing;

-- Storage buckets: app releases and the mentor's voice cache are public files (no personal data)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('releases', 'releases', true, 157286400, array['application/vnd.android.package-archive', 'application/json']),
       ('tts', 'tts', true, 5242880, array['audio/mpeg', 'application/json'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
