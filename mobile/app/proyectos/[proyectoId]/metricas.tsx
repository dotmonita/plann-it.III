import { Ionicons } from '@expo/vector-icons'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import React, { useMemo } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import type { AppColorsShape } from '../../../constants/theme'
import { GraficoParticipacion } from '../../../features/metricas/components/GraficoParticipacion'
import { calcularMetricas } from '../../../features/metricas/utils/calcular-metricas'
import { useDetalleProyecto } from '../../../features/proyectos/hooks/useDetalleProyecto'
import { useAppColors } from '../../../hooks/use-app-colors'

export default function MetricasScreen() {
  const colors = useAppColors()
  const styles = createStyles(colors)
  const { proyectoId } = useLocalSearchParams<{ proyectoId: string }>()
  const { detalle, cargando, error } = useDetalleProyecto(proyectoId)

  const metricas = useMemo(
    () => (detalle ? calcularMetricas(detalle) : null),
    [detalle]
  )

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'right', 'bottom', 'left']}>
      <Stack.Screen options={{ title: 'Métricas de participación' }} />

      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => router.back()}
          style={styles.headerButton}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>

        <Text style={styles.headerTitle}>Métricas de participación</Text>

        <View style={styles.headerSpacer} />
      </View>

      {cargando ? (
        <View style={styles.centro}>
          <ActivityIndicator size="large" color={colors.brand} />
        </View>
      ) : error || !metricas ? (
        <View style={styles.centro}>
          <Text style={styles.error}>{error || 'No fue posible calcular las métricas.'}</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.contenido}
          showsVerticalScrollIndicator={false}
        >
          {detalle && (
            <Text style={styles.subtitulo}>{detalle.proyecto.proyecto_nombre}</Text>
          )}

          <GraficoParticipacion metricas={metricas} />
        </ScrollView>
      )}
    </SafeAreaView>
  )
}

function createStyles(colors: AppColorsShape) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    headerButton: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: {
      flex: 1,
      color: colors.text,
      fontSize: 17,
      fontWeight: '700',
      textAlign: 'center',
    },
    headerSpacer: {
      width: 40,
    },
    centro: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    error: {
      color: colors.danger,
      fontSize: 14,
      textAlign: 'center',
    },
    contenido: {
      padding: 16,
      paddingBottom: 32,
      gap: 12,
    },
    subtitulo: {
      color: colors.textMuted,
      fontSize: 13,
      fontWeight: '600',
    },
  })
}
