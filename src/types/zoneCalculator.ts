export type ZonaId =
  | 'ZONA_1'
  | 'ZONA_2'
  | 'ZONA_3'
  | 'ZONA_4'
  | 'ZONA_5'
  | 'ESPECIAL_1'
  | 'ESPECIAL_2';

export interface TarifaZona {
  id: ZonaId;
  nombre: string;
  precio: number;
  condicion?: string;
}

export interface ColoniaBase {
  nombre: string;
  lat: number;
  lng: number;
  zonaFija?: ZonaId;
}

export interface ColoniaCalculada {
  nombre: string;
  km: number;
  zonaId: ZonaId;
  zonaNombre: string;
  precio: number;
  condicion?: string;
  editadaManualmente?: boolean;
  tiempoIdaMin?: number;        // Minutos solo de ida
  tiempoTotalMin?: number;      // Ida + vuelta + 10 min tolerancia
}

export interface Coords {
  latitude: number;
  longitude: number;
}

export interface MapaZonasLeafletProps {
  origen: Coords;
  sucursalNombre: string;
  destino: Coords | null;
  destinoTitulo?: string;
  poligonos: any;
  poligonoSeleccionado: any;
  onMapPress: (coords: Coords) => void;
  gpsCoords?: Coords | null;
}