"use client"

import { useEffect, useRef } from "react"
import type { GeoJSONSource, Map as MapaLibre, Marker } from "maplibre-gl"
import type * as maplibreglTipo from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import type { Geocerca, Unidad } from "@/lib/tipos"

// Mapa base gratuito y sin llave: MapLibre + OpenFreeMap (datos de OpenStreetMap).
const ESTILO = "https://tiles.openfreemap.org/styles/positron"
const GUADALAJARA: [number, number] = [-103.375, 20.665]
const PUNTOS_RASTRO = 40
const DURACION_ANIMACION = 2800 // ms; un poco menos que el intervalo de sincronización

type Props = {
  unidades: Unidad[]
  geocercas: Geocerca[]
  seleccionada: string | null
  onSeleccionar: (id: string) => void
}

type Animado = { marcador: Marker; el: HTMLDivElement; desde: [number, number]; hacia: [number, number]; inicio: number }

export function Mapa({ unidades, geocercas, seleccionada, onSeleccionar }: Props) {
  const contenedor = useRef<HTMLDivElement>(null)
  const lib = useRef<typeof maplibreglTipo | null>(null)
  const mapa = useRef<MapaLibre | null>(null)
  const listo = useRef(false)
  const marcadores = useRef(new Map<string, Animado>())
  const rastros = useRef(new Map<string, [number, number][]>())
  const alSeleccionar = useRef(onSeleccionar)
  const pendientes = useRef<{ unidades: Unidad[]; geocercas: Geocerca[] }>({ unidades, geocercas })

  useEffect(() => {
    alSeleccionar.current = onSeleccionar
  }, [onSeleccionar])

  // Crea el mapa una sola vez.
  useEffect(() => {
    let cancelado = false
    let cuadro = 0
    const animados = marcadores.current
    import("maplibre-gl").then((maplibregl) => {
      if (cancelado || !contenedor.current) return
      // Turbopack no copia el worker de MapLibre 6; se sirve desde public/ (lo deja ahí el postinstall).
      maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs")
      const m = new maplibregl.Map({ container: contenedor.current, style: ESTILO, center: GUADALAJARA, zoom: 10.6, attributionControl: { compact: true } })
      m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right")
      lib.current = maplibregl
      mapa.current = m
      m.on("load", () => {
        m.addSource("geocercas", { type: "geojson", data: { type: "FeatureCollection", features: [] } })
        m.addLayer({ id: "geocercas-relleno", type: "fill", source: "geocercas", paint: { "fill-color": ["get", "color"], "fill-opacity": 0.07 } })
        m.addLayer({ id: "geocercas-borde", type: "line", source: "geocercas", paint: { "line-color": ["get", "color"], "line-width": 2, "line-dasharray": [3, 2] } })
        m.addSource("rastros", { type: "geojson", data: { type: "FeatureCollection", features: [] } })
        m.addLayer({ id: "rastros", type: "line", source: "rastros", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#0f766e", "line-width": 3, "line-opacity": 0.35 } })
        listo.current = true
        pintar(pendientes.current.unidades, pendientes.current.geocercas)
      })

      // Mueve cada marcador suavemente entre la posición anterior y la nueva.
      const animar = (t: number) => {
        for (const a of animados.values()) {
          const f = Math.min(1, (t - a.inicio) / DURACION_ANIMACION)
          a.marcador.setLngLat([a.desde[0] + (a.hacia[0] - a.desde[0]) * f, a.desde[1] + (a.hacia[1] - a.desde[1]) * f])
        }
        cuadro = requestAnimationFrame(animar)
      }
      cuadro = requestAnimationFrame(animar)
    })
    return () => {
      cancelado = true
      cancelAnimationFrame(cuadro)
      animados.clear()
      mapa.current?.remove()
      mapa.current = null
      listo.current = false
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- pintar solo lee refs; el mapa se crea una sola vez
  }, [])

  function crearMarcador(u: Unidad & { lat: number; lng: number }): Animado {
    const el = document.createElement("div")
    el.className = "unidad-marcador"
    el.innerHTML = `<svg class="flecha" viewBox="0 0 30 30"><path d="M15 1 L19 7 L11 7 Z" fill="currentColor"/></svg><span class="punto">${u.id.slice(-2)}</span>`
    el.addEventListener("click", () => alSeleccionar.current(u.id))
    const posicion: [number, number] = [u.lng, u.lat]
    const marcador = new lib.current!.Marker({ element: el }).setLngLat(posicion).addTo(mapa.current!)
    return { marcador, el, desde: posicion, hacia: posicion, inicio: 0 }
  }

  function pintar(unidades: Unidad[], geocercas: Geocerca[]) {
    const m = mapa.current
    if (!m || !listo.current) return
    ;(m.getSource("geocercas") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: geocercas.map((g) => ({ type: "Feature", properties: { nombre: g.nombre, color: g.color }, geometry: g.geometria })),
    })

    const visibles = new Set<string>()
    for (const u of unidades) {
      if (u.lat === null || u.lng === null || u.estado === "taller") continue
      visibles.add(u.id)
      const destino: [number, number] = [u.lng, u.lat]
      let a = marcadores.current.get(u.id)
      if (!a) {
        a = crearMarcador({ ...u, lat: u.lat, lng: u.lng })
        marcadores.current.set(u.id, a)
      } else if (a.hacia[0] !== destino[0] || a.hacia[1] !== destino[1]) {
        const actual = a.marcador.getLngLat()
        a.desde = [actual.lng, actual.lat]
        a.hacia = destino
        a.inicio = performance.now()
      }
      a.el.dataset.estado = u.estado === "en_movimiento" ? "movimiento" : u.estado === "detenida" ? "detenida" : "apagada"
      a.el.title = `${u.id} · ${u.operador ?? "Sin operador"}`
      const flecha = a.el.querySelector<SVGElement>(".flecha")
      if (flecha) {
        flecha.style.transform = `rotate(${u.rumbo ?? 0}deg)`
        flecha.style.opacity = u.estado === "en_movimiento" ? "1" : "0"
        flecha.style.color = "oklch(0.35 0.06 190)"
      }

      if (u.estado !== "sin_senal") {
        const rastro = rastros.current.get(u.id) ?? []
        const ultimo = rastro.at(-1)
        if (!ultimo || ultimo[0] !== destino[0] || ultimo[1] !== destino[1]) rastro.push(destino)
        rastros.current.set(u.id, rastro.slice(-PUNTOS_RASTRO))
      }
    }
    for (const [id, a] of marcadores.current) {
      if (!visibles.has(id)) {
        a.marcador.remove()
        marcadores.current.delete(id)
        rastros.current.delete(id)
      }
    }
    ;(m.getSource("rastros") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: [...rastros.current].filter(([, r]) => r.length > 1).map(([id, r]) => ({ type: "Feature", properties: { id }, geometry: { type: "LineString", coordinates: r } })),
    })
  }

  useEffect(() => {
    pendientes.current = { unidades, geocercas }
    pintar(unidades, geocercas)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pintar solo lee refs
  }, [unidades, geocercas])

  useEffect(() => {
    for (const [id, a] of marcadores.current) a.el.dataset.activa = String(id === seleccionada)
    const u = unidades.find((x) => x.id === seleccionada)
    if (u?.lat != null && u.lng != null) mapa.current?.flyTo({ center: [u.lng, u.lat], zoom: Math.max(mapa.current.getZoom(), 13.5), duration: 900 })
    // Solo al cambiar la selección, no con cada posición nueva.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seleccionada])

  return <div ref={contenedor} className="size-full" />
}
