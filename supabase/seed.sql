-- Material global: etiquetas que la app espera. image_url queda vacío a propósito:
-- cargá fotos reales con permiso de uso (Storage) y actualizá la URL. Idempotente.
insert into public.media_assets (category, label)
select c, l from (values
  ('word','PAN'),('word','LECHE'),('word','MAMÁ'),('word','PAPÁ'),('word','AGUA'),('word','MESA'),
  ('word','SOL'),('word','PIE'),('word','MANO'),('word','PATO'),('word','CAMA'),('word','CASA'),
  ('emotion','FELIZ'),('emotion','TRISTE'),('emotion','ENOJADO'),('emotion','SORPRENDIDO'),('emotion','TRANQUILO'),('emotion','CANSADO'),
  ('articuleme','A'),('articuleme','E'),('articuleme','I'),('articuleme','O'),('articuleme','U'),('articuleme','MA'),('articuleme','PA')
) as v(c, l)
on conflict (category, label) where student_id is null do nothing;
