DO $$
DECLARE
  confirmed_id TEXT;
  event_confirmed_id TEXT;
BEGIN
  INSERT INTO "PipelineStage" ("id", "name", "order", "color")
  VALUES
    ('stage_visita_agendada', 'Visita agendada', 3, '#7c3aed'),
    ('stage_cotizacion_pendiente', 'Cotizacion pendiente', 4, '#f59e0b'),
    ('stage_negociacion', 'Negociacion', 6, '#ea580c'),
    ('stage_evento_confirmado', 'Evento confirmado', 8, '#16a34a')
  ON CONFLICT ("name") DO NOTHING;

  UPDATE "PipelineStage" SET "order" = 1, "color" = '#64748b' WHERE "name" = 'Nuevo lead';
  UPDATE "PipelineStage" SET "order" = 2, "color" = '#2563eb' WHERE "name" = 'Contactado';
  UPDATE "PipelineStage" SET "order" = 3, "color" = '#7c3aed' WHERE "name" = 'Visita agendada';
  UPDATE "PipelineStage" SET "order" = 4, "color" = '#f59e0b' WHERE "name" = 'Cotizacion pendiente';
  UPDATE "PipelineStage" SET "order" = 5, "color" = '#db2777' WHERE "name" = 'Cotizacion enviada';
  UPDATE "PipelineStage" SET "order" = 6, "color" = '#ea580c' WHERE "name" = 'Negociacion';
  UPDATE "PipelineStage" SET "order" = 7, "color" = '#d97706' WHERE "name" = 'Reserva tentativa';
  UPDATE "PipelineStage" SET "order" = 8, "color" = '#16a34a' WHERE "name" = 'Evento confirmado';
  UPDATE "PipelineStage" SET "order" = 9, "color" = '#dc2626' WHERE "name" = 'Perdido';

  SELECT "id" INTO confirmed_id FROM "PipelineStage" WHERE "name" = 'Confirmado' LIMIT 1;
  SELECT "id" INTO event_confirmed_id FROM "PipelineStage" WHERE "name" = 'Evento confirmado' LIMIT 1;

  IF confirmed_id IS NOT NULL AND event_confirmed_id IS NOT NULL THEN
    UPDATE "Opportunity" SET "stageId" = event_confirmed_id WHERE "stageId" = confirmed_id;
    DELETE FROM "PipelineStage" WHERE "id" = confirmed_id;
  END IF;

  UPDATE "PipelineStage"
  SET "name" = 'Visita agendada', "order" = 3, "color" = '#7c3aed'
  WHERE "name" = 'En seguimiento'
    AND NOT EXISTS (SELECT 1 FROM "PipelineStage" WHERE "name" = 'Visita agendada');

  IF EXISTS (SELECT 1 FROM "PipelineStage" WHERE "name" = 'En seguimiento')
     AND EXISTS (SELECT 1 FROM "PipelineStage" WHERE "name" = 'Visita agendada') THEN
    UPDATE "Opportunity"
    SET "stageId" = (SELECT "id" FROM "PipelineStage" WHERE "name" = 'Visita agendada' LIMIT 1)
    WHERE "stageId" = (SELECT "id" FROM "PipelineStage" WHERE "name" = 'En seguimiento' LIMIT 1);
    DELETE FROM "PipelineStage" WHERE "name" = 'En seguimiento';
  END IF;
END $$;
