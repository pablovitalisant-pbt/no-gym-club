-- Slice c12 (MEDIO 8): una sola sesion abierta por dia de plan y usuario.
-- Aditiva e idempotente: no borra ni modifica datos existentes.
-- NO aplicada por el Programador: la DB es compartida, la aplica el DT.
-- Las sesiones sueltas (plan_id null) no se ven afectadas (NULLs distintos).

create unique index if not exists idx_workout_sessions_one_open_per_plan_day
  on workout_sessions (user_id, plan_id, plan_day_index)
  where completed_at is null;
