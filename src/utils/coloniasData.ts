import {
  SucursalType,
  CLINICA_COORDENADAS,
  calcularDistancia,
} from 'src/types/sucursal';
import { ZonaId, TarifaZona, ColoniaBase, ColoniaCalculada } from 'src/types/zoneCalculator';

export const CARGO_FUERA_HORARIO = 130;

export const TOLERANCIA_ENTREGA_MIN = 5; // 5 min ida + 5 min vuelta = 10 min

export const TABULADOR_ZONAS: Record<ZonaId, TarifaZona> = {
  ZONA_1: { id: 'ZONA_1', nombre: 'Zona 1 (0 - 1 km)', precio: 155 },
  ZONA_2: { id: 'ZONA_2', nombre: 'Zona 2 (1 - 2 km)', precio: 175 },
  ZONA_3: { id: 'ZONA_3', nombre: 'Zona 3 (2 - 3 km)', precio: 190 },
  ZONA_4: { id: 'ZONA_4', nombre: 'Zona 4 (3 - 4 km)', precio: 210 },
  ZONA_5: { id: 'ZONA_5', nombre: 'Zona 5 (4 - 5 km)', precio: 230 },
  ESPECIAL_1: { id: 'ESPECIAL_1', nombre: 'Zona Especial 1', precio: 250 },
  ESPECIAL_2: {
    id: 'ESPECIAL_2',
    nombre: 'Zona Especial 2',
    precio: 500,
    condicion: 'Solo cliente conocido y consumo mayor a $2,000 + transporte',
  },
};

export const LISTA_ZONAS_EDITABLES: TarifaZona[] = Object.values(TABULADOR_ZONAS);

export const COLONIAS_BASE_CAMPECHE: ColoniaBase[] = [
  { nombre: 'Centro Histórico', lat: 19.8445, lng: -90.5356 },
  { nombre: 'Barrio de Santa Ana', lat: 19.8355, lng: -90.5315 },
  { nombre: 'Barrio de San Román', lat: 19.8385, lng: -90.5435 },
  { nombre: 'Barrio de Guadalupe', lat: 19.8515, lng: -90.5295 },
  { nombre: 'Barrio de San Francisco', lat: 19.8555, lng: -90.5245 },
  { nombre: 'Barrio de San José', lat: 19.8395, lng: -90.5310 },
  { nombre: 'Barrio de Santa Lucía', lat: 19.8425, lng: -90.5215 },
  { nombre: 'Barrio de la Ermita', lat: 19.8325, lng: -90.5210 },
  { nombre: 'Barrio de Siete Esquinas', lat: 19.8485, lng: -90.5280 },
  { nombre: 'Col. Cuatro Caminos', lat: 19.8330, lng: -90.5365 },
  { nombre: 'Col. Tomás Aznar', lat: 19.8265, lng: -90.5315 },
  { nombre: 'Col. Pablo García', lat: 19.8255, lng: -90.5405 },
  { nombre: 'Col. El Carmelo', lat: 19.8295, lng: -90.5435 },
  { nombre: 'Col. Aviación', lat: 19.8240, lng: -90.5260 },
  { nombre: 'Col. Bellavista', lat: 19.8215, lng: -90.5465 },
  { nombre: 'Col. Morelos', lat: 19.8185, lng: -90.5355 },
  { nombre: 'Col. San Rafael', lat: 19.8165, lng: -90.5445 },
  { nombre: 'Col. Polvorín', lat: 19.8125, lng: -90.5385 },
  { nombre: 'Col. Sascalum', lat: 19.8145, lng: -90.5285 },
  { nombre: 'Col. Minas', lat: 19.8195, lng: -90.5215 },
  { nombre: 'Col. Jardines', lat: 19.8275, lng: -90.5185 },
  { nombre: 'Col. Camino Real', lat: 19.8225, lng: -90.5165 },
  { nombre: 'Col. Kanisté', lat: 19.8155, lng: -90.5175 },
  { nombre: 'Col. 20 de Noviembre', lat: 19.8115, lng: -90.5235 },
  { nombre: 'Col. Electricistas', lat: 19.8190, lng: -90.5495 },
  { nombre: 'Col. Tepeyac', lat: 19.8235, lng: -90.5515 },
  { nombre: 'Col. Miramar', lat: 19.8285, lng: -90.5525 },
  { nombre: 'Col. Buenavista', lat: 19.8140, lng: -90.5535 },
  { nombre: 'Fracc. Prado', lat: 19.8326, lng: -90.5518 },
  { nombre: 'Fracc. Bosques de Campeche', lat: 19.8365, lng: -90.5485 },
  { nombre: 'Área Ah Kim Pech', lat: 19.8495, lng: -90.5365 },
  { nombre: 'Fracc. Villas de Ah Kim Pech', lat: 19.8535, lng: -90.5325 },
  { nombre: 'Fracc. Lavalle Urbina', lat: 19.8350, lng: -90.5390 },
  { nombre: 'Fracc. Justo Sierra', lat: 19.8315, lng: -90.5475 },
  { nombre: 'Fracc. Las Brisas', lat: 19.8260, lng: -90.5545 },
  { nombre: 'Fracc. Costa Blanca', lat: 19.8210, lng: -90.5585 },
  { nombre: 'Fracc. Residencial del Bosque', lat: 19.8375, lng: -90.5460 },
  { nombre: 'Fracc. Plan Chac', lat: 19.8215, lng: -90.5115 },
  { nombre: 'Fracc. Quinta Hermosa', lat: 19.8285, lng: -90.5125 },
  { nombre: 'Fracc. Las Flores', lat: 19.8175, lng: -90.5125 },
  { nombre: 'Fracc. Lomas de las Flores', lat: 19.8155, lng: -90.5095 },
  { nombre: 'Col. Lázaro Cárdenas', lat: 19.8085, lng: -90.5315 },
  { nombre: 'Col. Samulá', lat: 19.8065, lng: -90.5425 },
  { nombre: 'Col. Esperanza', lat: 19.8365, lng: -90.5085 },
  { nombre: 'Col. Leovigildo Gómez', lat: 19.8395, lng: -90.5025 },
  { nombre: 'Col. Ignacio Zaragoza', lat: 19.8435, lng: -90.5065 },
  { nombre: 'Col. Diana Laura', lat: 19.8045, lng: -90.5285 },
  { nombre: 'Col. Peña', lat: 19.8345, lng: -90.5155 },
  { nombre: 'Col. Vicente Guerrero', lat: 19.8310, lng: -90.5065 },
  { nombre: 'Col. Ampliación Revolución', lat: 19.8035, lng: -90.5355 },
  { nombre: 'Col. Revolución', lat: 19.8075, lng: -90.5365 },
  { nombre: 'Col. Fidel Velázquez', lat: 19.8385, lng: -90.4965 },
  { nombre: 'Fracc. Solidaridad Urbana', lat: 19.8325, lng: -90.4935 },
  { nombre: 'Fracc. Solidaridad Nacional', lat: 19.8285, lng: -90.4955 },
  { nombre: 'Fracc. Concordia', lat: 19.8245, lng: -90.4915 },
  { nombre: 'Fracc. Kalá', lat: 19.8445, lng: -90.4915 },
  { nombre: 'Fracc. Ex Hacienda Kalá', lat: 19.8485, lng: -90.4865 },
  { nombre: 'Fracc. Fovissste Belén', lat: 19.8355, lng: -90.5015 },
  { nombre: 'Fracc. Valle del Sol', lat: 19.8295, lng: -90.5015 },
  { nombre: 'Fracc. Villa Turquesa', lat: 19.8415, lng: -90.4885 },
  { nombre: 'Fracc. Colonial Campeche', lat: 19.8215, lng: -90.4985 },
  { nombre: 'Fracc. Vista Hermosa', lat: 19.8365, lng: -90.4895 },
  { nombre: 'Fracc. El Fénix', lat: 19.8265, lng: -90.5045 },
  { nombre: 'Fracc. Residencial Campeche', lat: 19.8195, lng: -90.5045 },
  { nombre: 'Fracc. Santa Bárbara', lat: 19.8425, lng: -90.4985 },
  { nombre: 'Fracc. Laureles', lat: 19.8335, lng: -90.4975 },
  { nombre: 'Fracc. Camino Real II', lat: 19.8235, lng: -90.5085 },
  { nombre: 'Fracc. Quinta de los Españoles', lat: 19.8455, lng: -90.4955 },
  { nombre: 'Fracc. Las Palmas', lat: 19.8395, lng: -90.4915 },
  { nombre: 'Fracc. Infonavit Las Flores', lat: 19.8185, lng: -90.5145 },
  { nombre: 'Fracc. Lindavista', lat: 19.8315, lng: -90.5095 },
  { nombre: 'Fracc. Villas de la Hacienda', lat: 19.8465, lng: -90.4835 },
  { nombre: 'Fracc. Paseos de Campeche', lat: 19.8225, lng: -90.4865 },
  { nombre: 'Col. Presidentes de México', lat: 19.8585, lng: -90.5085 },
  { nombre: 'Col. Mirador', lat: 19.8545, lng: -90.5165 },
  { nombre: 'Col. Palmas', lat: 19.8615, lng: -90.5145 },
  { nombre: 'Col. Héroe de Nacozari', lat: 19.8495, lng: -90.5125 },
  { nombre: 'Col. Flor de Limón', lat: 19.8565, lng: -90.5035 },
  { nombre: 'Col. 4 de Octubre', lat: 19.8625, lng: -90.5065 },
  { nombre: 'Fracc. Ramonal', lat: 19.8525, lng: -90.5195 },
  { nombre: 'Fracc. Villa Mercedes', lat: 19.8645, lng: -90.5125 },
  { nombre: 'Fracc. Campeche Hills', lat: 19.8665, lng: -90.5185 },
  { nombre: 'Fracc. Altavista', lat: 19.8595, lng: -90.5195 },
  { nombre: 'Imí', lat: 19.8745, lng: -90.4965, zonaFija: 'ESPECIAL_1' },
  { nombre: 'Imí II', lat: 19.8785, lng: -90.4925, zonaFija: 'ESPECIAL_1' },
  { nombre: 'Imí III', lat: 19.8815, lng: -90.4895, zonaFija: 'ESPECIAL_1' },
  { nombre: 'Hampolol', lat: 19.9185, lng: -90.4125, zonaFija: 'ESPECIAL_1' },
  { nombre: 'Mar Azul', lat: 19.8055, lng: -90.5845, zonaFija: 'ESPECIAL_1' },
  { nombre: 'Lerma', lat: 19.8115, lng: -90.5765, zonaFija: 'ESPECIAL_1' },
  { nombre: 'Kila Lerma', lat: 19.8025, lng: -90.5885, zonaFija: 'ESPECIAL_1' },
  { nombre: 'Fracc. Vista al Mar (Lerma)', lat: 19.8145, lng: -90.5725, zonaFija: 'ESPECIAL_1' },
  { nombre: 'Fracc. Siglo XXI', lat: 19.8125, lng: -90.4785 },
  { nombre: 'Fracc. Siglo XXIII', lat: 19.8095, lng: -90.4745 },
  { nombre: 'Chiná', lat: 19.7745, lng: -90.4965 },
  { nombre: 'Castamay', lat: 19.8165, lng: -90.4585 },
  { nombre: 'San Francisco Kobén', lat: 19.8985, lng: -90.4485 },
  { nombre: 'Chemblás', lat: 19.9085, lng: -90.4325 },
  { nombre: 'Bethania', lat: 19.9325, lng: -90.3985 },
  { nombre: 'Samulá Periferia / UAC Campus V', lat: 19.7965, lng: -90.5485 },
  { nombre: 'Playa Bonita', lat: 19.7915, lng: -90.6025 },
  { nombre: 'Campeche Country Club', lat: 19.7825, lng: -90.6145 },
];

export function calcularColoniaParaSucursal(
  colonia: ColoniaBase,
  sucursalKey: SucursalType,
  zonaManual?: ZonaId,
  preciosPersonalizados?: Partial<Record<ZonaId, number>>
): ColoniaCalculada {
  const origen = CLINICA_COORDENADAS[sucursalKey] || CLINICA_COORDENADAS.BAALAK_CENTRAL;
  const km = calcularDistancia(origen, {
    latitude: colonia.lat,
    longitude: colonia.lng,
  });

  // Factor 1.3 por trazado de calles urbanas a ~30 km/h (2 min/km)
  const tiempoIdaMin = Math.max(3, Math.round(km * 1.3 * 5));
  const tiempoTotalMin = tiempoIdaMin * 2 + TOLERANCIA_ENTREGA_MIN * 2;

  const baseTiempos = {
    tiempoIdaMin,
    tiempoTotalMin,
  };

  if (zonaManual && TABULADOR_ZONAS[zonaManual]) {
    const tarifa = TABULADOR_ZONAS[zonaManual];
    return {
      nombre: colonia.nombre,
      km: Number(km.toFixed(2)),
      zonaId: tarifa.id,
      zonaNombre: tarifa.nombre,
      precio: preciosPersonalizados?.[tarifa.id] ?? tarifa.precio,
      condicion: tarifa.condicion,
      editadaManualmente: true,
      ...baseTiempos,
    };
  }

  if (colonia.zonaFija && TABULADOR_ZONAS[colonia.zonaFija]) {
    const tarifa = TABULADOR_ZONAS[colonia.zonaFija];
    return {
      nombre: colonia.nombre,
      km: Number(km.toFixed(2)),
      zonaId: tarifa.id,
      zonaNombre: tarifa.nombre,
      precio: preciosPersonalizados?.[tarifa.id] ?? tarifa.precio,
      condicion: tarifa.condicion,
      ...baseTiempos,
    };
  }

  let zonaId: ZonaId = 'ESPECIAL_2';
  if (km <= 1) zonaId = 'ZONA_1';
  else if (km <= 2) zonaId = 'ZONA_2';
  else if (km <= 3) zonaId = 'ZONA_3';
  else if (km <= 4) zonaId = 'ZONA_4';
  else if (km <= 5) zonaId = 'ZONA_5';

  const tarifa = TABULADOR_ZONAS[zonaId];
  return {
    nombre: colonia.nombre,
    km: Number(km.toFixed(2)),
    zonaId: tarifa.id,
    zonaNombre: tarifa.nombre,
    precio: preciosPersonalizados?.[tarifa.id] ?? tarifa.precio,
    condicion: tarifa.condicion,
    ...baseTiempos,
  };
}