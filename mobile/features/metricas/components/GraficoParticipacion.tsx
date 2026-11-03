import React from 'react'
import { StyleSheet, Text, View } from 'react-native'

import type { AppColorsShape } from '../../../constants/theme'
import { useAppColors } from '../../../hooks/use-app-colors'

import type { MetricaMiembro, MetricasProyecto } from '../types'

const COLOR_COMPLETADA = '#2E9B5F'
const COLOR_EN_PROGRESO = '#6F45A5'
const COLOR_PENDIENTE = '#8A7CA8'

type Props = {
  metricas: MetricasProyecto
}

function Tarjeta({
  etiqueta,
  valor,
  color,
  styles,
}: {
  etiqueta: string
  valor: number
  color: string
  styles: ReturnType<typeof createStyles>
}) {
  return (
    <View style={styles.tarjeta}>
      <Text style={[styles.tarjetaValor, { color }]}>{valor}</Text>
      <Text style={styles.tarjetaEtiqueta}>{etiqueta}</Text>
    </View>
  )
}

function FilaMiembro({
  miembro,
  styles,
}: {
  miembro: MetricaMiembro
  styles: ReturnType<typeof createStyles>
}) {
  // Los flex de cada tramo reparten el ancho segun la proporcion de cada estado.
  // Si el miembro no tiene tareas asignadas no se dibuja ningun tramo.
  return (
    <View style={styles.fila}>
      <View style={styles.filaEncabezado}>
        <Text numberOfLines={1} style={styles.filaNombre}>
          {miembro.nombre}
        </Text>

        <Text style={styles.filaDetalle}>
          {miembro.completadas}/{miembro.asignadas} · {miembro.porcentajeAvance}%
        </Text>
      </View>

      <View
        accessibilityRole="progressbar"
        accessibilityLabel={
          `${miembro.nombre}: ${miembro.completadas} de ${miembro.asignadas} tareas completadas`
        }
        style={styles.barra}
      >
        {miembro.completadas > 0 && (
          <View style={{ flex: miembro.completadas, backgroundColor: COLOR_COMPLETADA }} />
        )}

        {miembro.enProgreso > 0 && (
          <View style={{ flex: miembro.enProgreso, backgroundColor: COLOR_EN_PROGRESO }} />
        )}

        {miembro.pendientes > 0 && (
          <View style={{ flex: miembro.pendientes, backgroundColor: COLOR_PENDIENTE }} />
        )}
      </View>
    </View>
  )
}

function FilaContribucion({
  miembro,
  styles,
}: {
  miembro: MetricaMiembro
  styles: ReturnType<typeof createStyles>
}) {
  return (
    <View style={styles.fila}>
      <View style={styles.filaEncabezado}>
        <Text numberOfLines={1} style={styles.filaNombre}>
          {miembro.nombre}
        </Text>

        <Text style={styles.filaDetalle}>{miembro.porcentajeContribucion}%</Text>
      </View>

      <View style={styles.barra}>
        <View
          style={{
            width: `${miembro.porcentajeContribucion}%`,
            backgroundColor: COLOR_COMPLETADA,
          }}
        />
      </View>
    </View>
  )
}

export function GraficoParticipacion({ metricas }: Props) {
  const colors = useAppColors()
  const styles = createStyles(colors)

  if (metricas.totalTareas === 0) {
    return (
      <View style={styles.vacio}>
        <Text style={styles.vacioTexto}>
          Este proyecto todavía no tiene tareas registradas.
        </Text>
      </View>
    )
  }

  const hayContribucion = metricas.miembros.some((m) => m.completadas > 0)

  return (
    <View style={styles.contenedor}>
      <View style={styles.seccion}>
        <Text style={styles.seccionTitulo}>Avance del proyecto</Text>

        <View style={styles.tarjetas}>
          <Tarjeta etiqueta="Total" valor={metricas.totalTareas} color={colors.text} styles={styles} />
          <Tarjeta etiqueta="Completadas" valor={metricas.porEstado.COMPLETADA} color={COLOR_COMPLETADA} styles={styles} />
          <Tarjeta etiqueta="En progreso" valor={metricas.porEstado.EN_PROGRESO} color={COLOR_EN_PROGRESO} styles={styles} />
          <Tarjeta etiqueta="Pendientes" valor={metricas.porEstado.PENDIENTE} color={COLOR_PENDIENTE} styles={styles} />
        </View>

        <View style={styles.filaEncabezado}>
          <Text style={styles.filaNombre}>Completado</Text>
          <Text style={styles.filaDetalle}>{metricas.porcentajeAvance}%</Text>
        </View>

        <View style={styles.barra}>
          <View
            style={{
              width: `${metricas.porcentajeAvance}%`,
              backgroundColor: COLOR_COMPLETADA,
            }}
          />
        </View>

        {metricas.sinAsignar > 0 && (
          <Text style={styles.nota}>
            {metricas.sinAsignar}
            {metricas.sinAsignar === 1 ? ' tarea sin responsable asignado.' : ' tareas sin responsable asignado.'}
          </Text>
        )}
      </View>

      <View style={styles.seccion}>
        <Text style={styles.seccionTitulo}>Avance por miembro</Text>

        {metricas.miembros.length === 0 ? (
          <Text style={styles.nota}>
            Todavía no hay tareas asignadas a los miembros del equipo.
          </Text>
        ) : (
          <>
            {metricas.miembros.map((miembro) => (
              <FilaMiembro key={miembro.miembroProyectoId} miembro={miembro} styles={styles} />
            ))}

            <View style={styles.leyenda}>
              <View style={styles.leyendaItem}>
                <View style={[styles.leyendaPunto, { backgroundColor: COLOR_COMPLETADA }]} />
                <Text style={styles.leyendaTexto}>Completada</Text>
              </View>

              <View style={styles.leyendaItem}>
                <View style={[styles.leyendaPunto, { backgroundColor: COLOR_EN_PROGRESO }]} />
                <Text style={styles.leyendaTexto}>En progreso</Text>
              </View>

              <View style={styles.leyendaItem}>
                <View style={[styles.leyendaPunto, { backgroundColor: COLOR_PENDIENTE }]} />
                <Text style={styles.leyendaTexto}>Pendiente</Text>
              </View>
            </View>
          </>
        )}
      </View>

      {hayContribucion && (
        <View style={styles.seccion}>
          <Text style={styles.seccionTitulo}>Contribución al trabajo completado</Text>

          <Text style={styles.nota}>
            Porcentaje de las tareas completadas del proyecto que corresponde a cada miembro.
          </Text>

          {metricas.miembros
            .filter((miembro) => miembro.completadas > 0)
            .map((miembro) => (
              <FilaContribucion key={miembro.miembroProyectoId} miembro={miembro} styles={styles} />
            ))}
        </View>
      )}
    </View>
  )
}

function createStyles(colors: AppColorsShape) {
  return StyleSheet.create({
    contenedor: {
      gap: 16,
    },
    seccion: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      gap: 10,
    },
    seccionTitulo: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
    },
    tarjetas: {
      flexDirection: 'row',
      gap: 8,
    },
    tarjeta: {
      flex: 1,
      alignItems: 'center',
      backgroundColor: colors.background,
      borderRadius: 8,
      paddingVertical: 10,
      paddingHorizontal: 4,
    },
    tarjetaValor: {
      fontSize: 20,
      fontWeight: '700',
    },
    tarjetaEtiqueta: {
      color: colors.textMuted,
      fontSize: 11,
      marginTop: 2,
      textAlign: 'center',
    },
    fila: {
      gap: 4,
    },
    filaEncabezado: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    filaNombre: {
      flex: 1,
      color: colors.text,
      fontSize: 14,
      fontWeight: '600',
    },
    filaDetalle: {
      color: colors.textMuted,
      fontSize: 12,
      fontVariant: ['tabular-nums'],
    },
    barra: {
      flexDirection: 'row',
      height: 14,
      borderRadius: 7,
      overflow: 'hidden',
      backgroundColor: colors.brandSoft,
    },
    nota: {
      color: colors.textMuted,
      fontSize: 12,
    },
    leyenda: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      marginTop: 4,
    },
    leyendaItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    leyendaPunto: {
      width: 10,
      height: 10,
      borderRadius: 5,
    },
    leyendaTexto: {
      color: colors.textMuted,
      fontSize: 12,
    },
    vacio: {
      padding: 24,
      alignItems: 'center',
    },
    vacioTexto: {
      color: colors.textMuted,
      fontSize: 14,
      textAlign: 'center',
    },
  })
}
