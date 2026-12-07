// «Hoy» se ancla a la zona horaria del negocio, no a la del servidor.
export const ZONA_HORARIA = "America/Mexico_City"

export function hoyIsoMx(fecha = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_HORARIA }).format(fecha)
}

export function haceDiasIsoMx(dias: number) {
  return hoyIsoMx(new Date(Date.now() - dias * 864e5))
}
