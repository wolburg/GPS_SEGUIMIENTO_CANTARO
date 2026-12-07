// Tipos compartidos entre servidor y navegador.

export type EstadoUnidad = "en_movimiento" | "detenida" | "apagada" | "sin_senal" | "taller"

export type Unidad = {
  id: string
  placas: string
  modelo: string
  operador: string | null
  estado: EstadoUnidad
  tieneGps: boolean
  lat: number | null
  lng: number | null
  velocidadKmh: number | null
  rumbo: number | null
  ultimaSenal: string | null
}

export type Geocerca = {
  id: string
  nombre: string
  tipo: "zona_reparto" | "planta" | "restringida"
  color: string
  geometria: { type: "Polygon"; coordinates: [number, number][][] }
}

export type Integracion = {
  estado: "desconectada" | "conectada" | "error"
  apiUrl: string | null
  conectadaEn: string | null
  ultimaSincronizacion: string | null
  ultimoError: string | null
}

export type Indicadores = {
  pedidosHoy: number
  entregadosHoy: number
  garrafonesHoy: number
  ventasHoy: number
  ventasSemana: number
}

export type Tablero = {
  unidades: Unidad[]
  geocercas: Geocerca[]
  integracion: Integracion
  indicadores: Indicadores
}
