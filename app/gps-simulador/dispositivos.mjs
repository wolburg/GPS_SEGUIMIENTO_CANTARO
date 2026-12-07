// Dispositivos que «Rastrea GPS» (proveedor ficticio) tiene instalados en la flota de Cántaro.
// Cada uno recorre en bucle una ruta: planta → paradas de reparto → planta. Coordenadas [lng, lat].
export const PLANTA = [-103.4235, 20.6905] // Planta Cántaro, Zapopan (Av. Vallarta)

export const DISPOSITIVOS = [
  { id: "rst-10421", imei: "865413050010421", etiqueta: "CNT-U01", paradas: [[-103.3700, 20.6740], [-103.3880, 20.6930]] }, // Chapultepec, Providencia
  { id: "rst-10422", imei: "865413050010422", etiqueta: "CNT-U02", paradas: [[-103.3475, 20.6767], [-103.3394, 20.6741]] }, // Centro, San Juan de Dios
  { id: "rst-10423", imei: "865413050010423", etiqueta: "CNT-U03", paradas: [[-103.3913, 20.7213], [-103.3770, 20.7110]] }, // Zapopan centro, Plaza Patria
  { id: "rst-10424", imei: "865413050010424", etiqueta: "CNT-U04", paradas: [[-103.3110, 20.6400], [-103.4010, 20.6500]] }, // Tlaquepaque, Plaza del Sol
  { id: "rst-10425", imei: "865413050010425", etiqueta: "CNT-U05", paradas: [[-103.4010, 20.6667], [-103.4120, 20.6560]] }, // Chapalita, Ciudad del Sol
  { id: "rst-10426", imei: "865413050010426", etiqueta: "CNT-U06", paradas: [[-103.4120, 20.7100], [-103.3950, 20.7050]] }, // Puerta de Hierro, Colomos
  { id: "rst-10427", imei: "865413050010427", etiqueta: "CNT-U07", paradas: [[-103.4440, 20.4740]] },                     // Tlajomulco (sale de la zona)
  { id: "rst-10428", imei: "865413050010428", etiqueta: "CNT-U08", paradas: [[-103.3150, 20.6950], [-103.3330, 20.7230]] }, // Oblatos, Huentitán
]
