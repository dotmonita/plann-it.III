import type { DetalleProyecto, EstadoTarea, Tarea } from '../../proyectos/types'
import type { MetricaMiembro, MetricasProyecto } from '../types'

function porcentaje(parte: number, total: number): number {
  return total === 0 ? 0 : Math.round((parte / total) * 100)
}

function aplanarTareas(detalle: DetalleProyecto): Tarea[] {
  return detalle.tableros.flatMap((tablero) =>
    tablero.listas.flatMap((lista) => lista.tareas)
  )
}

/**
 * Calcula las metricas de participacion a partir del detalle del proyecto que
 * ya trae la pantalla: no hace consultas adicionales.
 *
 * Una tarea con varios responsables cuenta para cada uno de ellos, por lo que
 * la suma de "asignadas" puede superar el total de tareas del proyecto.
 */
export function calcularMetricas(detalle: DetalleProyecto): MetricasProyecto {
  const tareas = aplanarTareas(detalle)

  const porEstado: Record<EstadoTarea, number> = {
    PENDIENTE: 0,
    EN_PROGRESO: 0,
    COMPLETADA: 0,
  }

  const acumulador = new Map<string, MetricaMiembro>()
  let sinAsignar = 0

  tareas.forEach((tarea) => {
    const estado = tarea.tarea_estado as EstadoTarea

    if (estado in porEstado) {
      porEstado[estado] += 1
    }

    if (tarea.asignaciones.length === 0) {
      sinAsignar += 1
      return
    }

    tarea.asignaciones.forEach((asignacion) => {
      const actual = acumulador.get(asignacion.miembro_proyecto_id) ?? {
        miembroProyectoId: asignacion.miembro_proyecto_id,
        usuarioId: asignacion.usuario_id,
        nombre: asignacion.usuario_nombre,
        asignadas: 0,
        completadas: 0,
        enProgreso: 0,
        pendientes: 0,
        porcentajeAvance: 0,
        porcentajeContribucion: 0,
      }

      actual.asignadas += 1

      if (estado === 'COMPLETADA') {
        actual.completadas += 1
      } else if (estado === 'EN_PROGRESO') {
        actual.enProgreso += 1
      } else {
        actual.pendientes += 1
      }

      acumulador.set(asignacion.miembro_proyecto_id, actual)
    })
  })

  // El total de referencia para la contribucion son las tareas completadas que
  // tienen responsable: las completadas sin asignar no se atribuyen a nadie.
  const completadasConResponsable = [...acumulador.values()]
    .reduce((suma, miembro) => suma + miembro.completadas, 0)

  const miembros = [...acumulador.values()]
    .map((miembro) => ({
      ...miembro,
      porcentajeAvance: porcentaje(miembro.completadas, miembro.asignadas),
      porcentajeContribucion: porcentaje(miembro.completadas, completadasConResponsable),
    }))
    .sort((a, b) =>
      b.completadas - a.completadas
      || b.asignadas - a.asignadas
      || a.nombre.localeCompare(b.nombre, 'es')
    )

  return {
    totalTareas: tareas.length,
    porEstado,
    sinAsignar,
    porcentajeAvance: porcentaje(porEstado.COMPLETADA, tareas.length),
    miembros,
  }
}
