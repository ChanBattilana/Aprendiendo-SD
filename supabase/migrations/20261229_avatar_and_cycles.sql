-- ============================================================================
-- Migración incremental: avatar_config + soporte metadata.cycle
-- Ejecutar en Supabase SQL Editor si la tabla students ya existe.
-- ============================================================================

alter table public.students
  add column if not exists avatar_config jsonb not null default '{
    "skinTone": "#E8B896",
    "hairColor": "#3B2820",
    "hairStyle": "short",
    "eyeColor": "#4A3728",
    "accessory": "none",
    "outfitColor": "#0D9488",
    "expression": "smile"
  }'::jsonb;

-- Índice útil para consultar ciclos de repetición (3R) en progress_events.metadata
create index if not exists idx_progress_metadata_cycle
  on public.progress_events using gin (metadata);
