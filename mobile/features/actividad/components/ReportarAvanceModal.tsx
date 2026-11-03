import { Ionicons } from '@expo/vector-icons'
import * as DocumentPicker from 'expo-document-picker'
import { useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useAppColors } from '../../../hooks/use-app-colors'
import type { AppColorsShape } from '../../../constants/theme'
import { useReportarAvance } from '../hooks/useReportarAvance'

import type { ArchivoSeleccionado, Avance } from '../types'
import type { Tarea } from '../../proyectos/types'

type Props = {
  tarea: Tarea | null
  onClose: () => void
}

function formatearFecha(iso: string) {
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

function AvanceItem({ avance, styles }: { avance: Avance; styles: ReturnType<typeof createStyles> }) {
  return (
    <View style={styles.avanceItem}>
      <View style={styles.avanceHeader}>
        <Text style={styles.avanceUsuario}>{avance.usuarioNombre}</Text>
        <Text style={styles.avanceFecha}>{formatearFecha(avance.fecha)}</Text>
      </View>

      {avance.descripcion ? (
        <Text style={styles.avanceTexto}>{avance.descripcion}</Text>
      ) : null}

      {avance.archivo ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => Linking.openURL(avance.archivo!.url)}
          style={styles.avanceArchivo}
        >
          <Ionicons name="document-attach-outline" size={16} />
          <Text style={styles.avanceArchivoNombre} numberOfLines={1}>
            {avance.archivo.nombre}
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}

export function ReportarAvanceModal({ tarea, onClose }: Props) {
  const colors = useAppColors()
  const styles = createStyles(colors)
  const { avances, cargando, enviando, error, reportar } = useReportarAvance(
    tarea?.tarea_id ?? null
  )
  const [texto, setTexto] = useState('')
  const [archivoAdjunto, setArchivoAdjunto] = useState<ArchivoSeleccionado | null>(null)

  function cerrar() {
    if (enviando) {
      return
    }

    setTexto('')
    setArchivoAdjunto(null)
    onClose()
  }

  async function seleccionarArchivo() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      })

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0]
        const nameParts = file.name.split('.')
        const ext = nameParts.length > 1 ? `.${nameParts.pop()}` : ''
        const baseName = nameParts.join('.')

        setArchivoAdjunto({
          uri: file.uri,
          nombreBase: baseName,
          extension: ext,
          mimeType: file.mimeType || 'application/octet-stream',
          tamano: file.size ?? 0,
        })
      }
    } catch (err) {
      Alert.alert('No fue posible seleccionar el archivo', 'Intenta nuevamente.')
    }
  }

  async function enviarAvance() {
    const enviado = await reportar(texto, archivoAdjunto)

    if (enviado) {
      setTexto('')
      setArchivoAdjunto(null)
    }
  }

  return (
    <Modal
      visible={tarea !== null}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={cerrar}
    >
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title}>Reportar avance</Text>
              <Text style={styles.subtitle} numberOfLines={2}>
                {tarea?.tarea_nombre}
              </Text>
            </View>
            <Pressable
              accessibilityLabel="Cerrar"
              accessibilityRole="button"
              hitSlop={8}
              onPress={cerrar}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
          </View>

          {cargando ? (
            <View style={styles.center}>
              <ActivityIndicator color={colors.brand} />
            </View>
          ) : (
            <FlatList
              data={avances}
              keyExtractor={(item) => item.actividadId}
              contentContainerStyle={styles.lista}
              renderItem={({ item }) => <AvanceItem avance={item} styles={styles} />}
              ListEmptyComponent={
                <Text style={styles.vacio}>Todavía no hay avances reportados.</Text>
              }
            />
          )}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.footer}>
            {archivoAdjunto ? (
              <View style={styles.archivoPreview}>
                <Ionicons name="document-attach-outline" size={16} />
                <Text style={styles.archivoPreviewNombre} numberOfLines={1}>
                  {archivoAdjunto.nombreBase}
                  {archivoAdjunto.extension}
                </Text>
                <Pressable onPress={() => setArchivoAdjunto(null)} hitSlop={6}>
                  <Ionicons name="close-circle" size={16} color={colors.textMuted} />
                </Pressable>
              </View>
            ) : null}

            <View style={styles.inputRow}>
              <Pressable
                accessibilityLabel="Adjuntar archivo"
                accessibilityRole="button"
                disabled={enviando}
                onPress={seleccionarArchivo}
                style={styles.attachButton}
              >
                <Ionicons name="attach" size={22} color={colors.textMuted} />
              </Pressable>

              <TextInput
                accessibilityLabel="Texto del avance"
                editable={!enviando}
                multiline
                onChangeText={setTexto}
                placeholder="Describe el avance realizado..."
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                value={texto}
              />

              <Pressable
                accessibilityLabel="Enviar avance"
                accessibilityRole="button"
                disabled={enviando}
                onPress={enviarAvance}
                style={styles.sendButton}
              >
                {enviando ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="send" size={18} color="#FFFFFF" />
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}

function createStyles(colors: AppColorsShape) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    container: {
      flex: 1,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerText: {
      flex: 1,
      gap: 2,
    },
    title: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
    },
    subtitle: {
      color: colors.textMuted,
      fontSize: 13,
    },
    closeButton: {
      width: 32,
      height: 32,
      alignItems: 'center',
      justifyContent: 'center',
    },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    lista: {
      padding: 16,
      gap: 12,
      flexGrow: 1,
    },
    vacio: {
      color: colors.textMuted,
      fontSize: 14,
      textAlign: 'center',
      marginTop: 24,
    },
    avanceItem: {
      backgroundColor: colors.surface,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      gap: 6,
    },
    avanceHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    avanceUsuario: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700',
    },
    avanceFecha: {
      color: colors.textMuted,
      fontSize: 11,
    },
    avanceTexto: {
      color: colors.text,
      fontSize: 14,
    },
    avanceArchivo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.background,
      borderRadius: 8,
      paddingVertical: 6,
      paddingHorizontal: 8,
    },
    avanceArchivoNombre: {
      color: colors.brand,
      fontSize: 12,
      flexShrink: 1,
    },
    error: {
      color: colors.danger,
      fontSize: 13,
      textAlign: 'center',
      paddingHorizontal: 16,
    },
    footer: {
      padding: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      gap: 8,
    },
    archivoPreview: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.brandSoft,
      borderRadius: 8,
      paddingVertical: 6,
      paddingHorizontal: 10,
      alignSelf: 'flex-start',
    },
    archivoPreviewNombre: {
      color: colors.text,
      fontSize: 12,
      maxWidth: 200,
    },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 8,
    },
    attachButton: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    input: {
      flex: 1,
      maxHeight: 100,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
      color: colors.text,
      backgroundColor: colors.surface,
      fontSize: 14,
    },
    sendButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.brand,
    },
  })
}
