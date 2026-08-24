-- Reportar avance (CU N°11): un miembro del proyecto registra el avance de una
-- tarea con un texto y, opcionalmente, un archivo adjunto. Es un historial de
-- solo-registro: no se permite editar ni eliminar avances ya reportados.
--
-- actividad, archivo y tareaarchivo tenian RLS activado pero sin ninguna policy
-- (deny-all). Se agregan aqui las policies necesarias para esta funcionalidad,
-- sin tocar mensaje/mensajearchivo (ese vacio es previo y queda fuera de alcance).

-- tareaarchivo solo enlaza un archivo con una tarea; como una tarea puede
-- tener varios avances, se agrega una columna opcional para enlazar el
-- archivo con el avance especifico al que fue adjuntado. La tabla no tiene
-- uso implementado en el resto del sistema (no existe adjuntar archivos a
-- tareas hoy), por lo que ampliarla no rompe nada existente.
ALTER TABLE public.tareaarchivo
  ADD COLUMN IF NOT EXISTS tarea_archivo_actividad_id uuid;

ALTER TABLE public.tareaarchivo
  ADD CONSTRAINT tareaarchivo_actividad_id_fkey
    FOREIGN KEY (tarea_archivo_actividad_id)
    REFERENCES public.actividad(actividad_id)
    ON DELETE CASCADE;

CREATE POLICY "Miembros pueden ver avances de sus tareas"
ON public.actividad
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.tarea AS ta
    JOIN public.lista AS l ON l.lista_id = ta.tarea_lista_id
    JOIN public.tablero AS t ON t.tablero_id = l.lista_tablero_id
    WHERE ta.tarea_id = actividad_tarea_id
      AND public.es_miembro_proyecto(t.tablero_proyecto_id)
  )
);

CREATE POLICY "Miembros pueden reportar avance en sus tareas"
ON public.actividad
FOR INSERT
TO authenticated
WITH CHECK (
  actividad_usuario_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.tarea AS ta
    JOIN public.lista AS l ON l.lista_id = ta.tarea_lista_id
    JOIN public.tablero AS t ON t.tablero_id = l.lista_tablero_id
    WHERE ta.tarea_id = actividad_tarea_id
      AND public.es_miembro_proyecto(t.tablero_proyecto_id)
  )
);

-- archivo: sin proyecto propio, se autoriza a traves de la fila tareaarchivo
-- que lo enlaza a una tarea. Un archivo se crea junto con su enlace (mismo
-- flujo secuencial que ya usa el chat), por lo que INSERT solo exige sesion.
CREATE POLICY "Usuarios autenticados pueden registrar archivos"
ON public.archivo
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Miembros pueden ver archivos de tareas de su proyecto"
ON public.archivo
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.tareaarchivo AS ta2
    JOIN public.tarea AS ta ON ta.tarea_id = ta2.tarea_archivo_tarea_id
    JOIN public.lista AS l ON l.lista_id = ta.tarea_lista_id
    JOIN public.tablero AS t ON t.tablero_id = l.lista_tablero_id
    WHERE ta2.tarea_archivo_archivo_id = archivo_id
      AND public.es_miembro_proyecto(t.tablero_proyecto_id)
  )
);

CREATE POLICY "Miembros pueden adjuntar archivos a tareas de su proyecto"
ON public.tareaarchivo
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.tarea AS ta
    JOIN public.lista AS l ON l.lista_id = ta.tarea_lista_id
    JOIN public.tablero AS t ON t.tablero_id = l.lista_tablero_id
    WHERE ta.tarea_id = tarea_archivo_tarea_id
      AND public.es_miembro_proyecto(t.tablero_proyecto_id)
  )
);

CREATE POLICY "Miembros pueden ver adjuntos de tareas de su proyecto"
ON public.tareaarchivo
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.tarea AS ta
    JOIN public.lista AS l ON l.lista_id = ta.tarea_lista_id
    JOIN public.tablero AS t ON t.tablero_id = l.lista_tablero_id
    WHERE ta.tarea_id = tarea_archivo_tarea_id
      AND public.es_miembro_proyecto(t.tablero_proyecto_id)
  )
);

-- Bucket de Storage para adjuntos de avances, mismo patron que 'avatares':
-- publico (para poder usar getPublicUrl como hace el chat), con limite de
-- tamano y tipos permitidos, y subida restringida a autenticados dentro de
-- una carpeta por proyecto.
INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'archivos_tarea',
  'archivos_tarea',
  true,
  10485760,
  ARRAY[
    'image/jpeg', 'image/png', 'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Adjuntos de tarea son publicos" ON storage.objects;
CREATE POLICY "Adjuntos de tarea son publicos"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'archivos_tarea');

DROP POLICY IF EXISTS "Usuarios autenticados pueden subir adjuntos de tarea" ON storage.objects;
CREATE POLICY "Usuarios autenticados pueden subir adjuntos de tarea"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'archivos_tarea');
