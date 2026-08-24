import { useCallback, useEffect, useState } from 'react'

import { obtenerAvances, registrarAvance } from '../services/actividad.service'

import type { ArchivoSeleccionado, Avance } from '../types'

export function useReportarAvance(tareaId: string | null) {
  const [avances, setAvances] = useState<Avance[]>([])
  const [cargando, setCargando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    if (!tareaId) {
      setAvances([])
      return
    }

    try {
      setCargando(true)
      setError(null)
      setAvances(await obtenerAvances(tareaId))
    } catch (err) {
      console.error('Error al cargar avances:', err)
      setError('No fue posible cargar el historial de avances.')
    } finally {
      setCargando(false)
    }
  }, [tareaId])

  useEffect(() => {
    void cargar()
  }, [cargar])

  async function reportar(texto: string, archivo?: ArchivoSeleccionado | null) {
    if (!tareaId) {
      return false
    }

    const textoLimpio = texto.trim()
    if (!textoLimpio && !archivo) {
      setError('Debes ingresar un texto o adjuntar un archivo para reportar el avance.')
      return false
    }

    try {
      setEnviando(true)
      setError(null)
      await registrarAvance(tareaId, textoLimpio, archivo)
      await cargar()
      return true
    } catch (err) {
      console.error('Error al registrar avance:', err)
      const archivoInvalido = err instanceof Error && err.message === 'ARCHIVO_INVALIDO'
      setError(
        archivoInvalido
          ? 'El archivo no cumple con el formato o tamaño permitido.'
          : 'No fue posible registrar el avance.'
      )
      return false
    } finally {
      setEnviando(false)
    }
  }

  return {
    avances,
    cargando,
    enviando,
    error,
    cargar,
    reportar,
  }
}
