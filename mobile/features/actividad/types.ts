export type ArchivoAvance = {
  archivoId: string
  nombre: string
  url: string
  tipo: string
  tamano: number
}

export type Avance = {
  actividadId: string
  usuarioId: string
  usuarioNombre: string
  descripcion: string
  fecha: string
  archivo: ArchivoAvance | null
}

export type ArchivoSeleccionado = {
  uri: string
  nombreBase: string
  extension: string
  mimeType: string
  tamano: number
}
