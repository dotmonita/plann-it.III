import { supabase } from '../../../lib/supabase'

import type { ArchivoSeleccionado, Avance } from '../types'

export async function obtenerAvances(tareaId: string): Promise<Avance[]> {
  const { data, error } = await supabase
    .from('actividad')
    .select(`
      actividad_id,
      actividad_usuario_id,
      actividad_desc,
      actividad_fecha,
      usuario (
        usuario_nombre
      ),
      tareaarchivo!tareaarchivo_actividad_id_fkey (
        archivo (
          archivo_id,
          archivo_nombre,
          archivo_url,
          archivo_tipo,
          archivo_tamano
        )
      )
    `)
    .eq('actividad_tarea_id', tareaId)
    .order('actividad_fecha', { ascending: false })

  if (error) {
    throw error
  }

  return (data || []).map((fila: any) => {
    const archivoRelacionado = fila.tareaarchivo?.[0]?.archivo ?? null

    return {
      actividadId: fila.actividad_id,
      usuarioId: fila.actividad_usuario_id,
      usuarioNombre: fila.usuario?.usuario_nombre ?? 'Usuario',
      descripcion: fila.actividad_desc,
      fecha: fila.actividad_fecha,
      archivo: archivoRelacionado
        ? {
            archivoId: archivoRelacionado.archivo_id,
            nombre: archivoRelacionado.archivo_nombre,
            url: archivoRelacionado.archivo_url,
            tipo: archivoRelacionado.archivo_tipo,
            tamano: archivoRelacionado.archivo_tamano,
          }
        : null,
    }
  })
}

export async function registrarAvance(
  tareaId: string,
  texto: string,
  archivoObj?: ArchivoSeleccionado | null
): Promise<void> {
  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (userError || !userData.user) {
    throw new Error('No autorizado')
  }

  const { data: actividadData, error: actividadError } = await supabase
    .from('actividad')
    .insert({
      actividad_tarea_id: tareaId,
      actividad_usuario_id: userData.user.id,
      actividad_desc: texto.trim(),
      actividad_tipo: 'AVANCE',
      actividad_fecha: new Date().toISOString(),
    })
    .select('actividad_id')
    .single()

  if (actividadError) {
    throw actividadError
  }

  if (!archivoObj) {
    return
  }

  const nombreCompleto = `${archivoObj.nombreBase}${archivoObj.extension}`
  const filePath = `${tareaId}/${Date.now()}_${nombreCompleto.replace(/\s+/g, '_')}`

  const formData = new FormData()
  formData.append('file', {
    uri: archivoObj.uri,
    name: nombreCompleto,
    type: archivoObj.mimeType,
  } as any)

  const { error: uploadError } = await supabase.storage
    .from('archivos_tarea')
    .upload(filePath, formData)

  if (uploadError) {
    // el bucket rechaza el archivo si excede el tamaño o el tipo permitidos
    throw new Error('ARCHIVO_INVALIDO')
  }

  const { data: publicUrlData } = supabase.storage
    .from('archivos_tarea')
    .getPublicUrl(filePath)

  const { data: fileData, error: fileError } = await supabase
    .from('archivo')
    .insert({
      archivo_nombre: nombreCompleto,
      archivo_url: publicUrlData.publicUrl,
      archivo_tipo: archivoObj.mimeType,
      archivo_tamano: archivoObj.tamano,
      archivo_fecha_subida: new Date().toISOString(),
    })
    .select('archivo_id')
    .single()

  if (fileError) {
    throw fileError
  }

  const { error: relError } = await supabase
    .from('tareaarchivo')
    .insert({
      tarea_archivo_archivo_id: fileData.archivo_id,
      tarea_archivo_tarea_id: tareaId,
      tarea_archivo_actividad_id: actividadData.actividad_id,
    })

  if (relError) {
    throw relError
  }
}
