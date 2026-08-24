import type { EstadoTarea } from '../proyectos/types'

export type MetricaMiembro = {
  miembroProyectoId: string
  usuarioId: string
  nombre: string
  asignadas: number
  completadas: number
  enProgreso: number
  pendientes: number
  /** Avance propio: completadas sobre las tareas que tiene asignadas. */
  porcentajeAvance: number
  /** Participacion: completadas suyas sobre el total completado del proyecto. */
  porcentajeContribucion: number
}

export type MetricasProyecto = {
  totalTareas: number
  porEstado: Record<EstadoTarea, number>
  sinAsignar: number
  /** Avance del proyecto: completadas sobre el total de tareas. */
  porcentajeAvance: number
  miembros: MetricaMiembro[]
}
