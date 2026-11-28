const fs = require('fs');

const poligonosPath = 'assets/colonias_coatza_poligonos.json';
const raw = JSON.parse(fs.readFileSync(poligonosPath, 'utf8'));

const ESPECIALES_1 = ['imi', 'hampolol', 'mar azul', 'lerma', 'kila'];

const capitalizar = (texto) => {
  const minusculas = ['de', 'del', 'la', 'las', 'los', 'y', 'el'];
  return texto
    .toLowerCase()
    .split(' ')
    .map((palabra, i) =>
      i > 0 && minusculas.includes(palabra)
        ? palabra
        : palabra.charAt(0).toUpperCase() + palabra.slice(1)
    )
    .join(' ');
};

// Calcular centroide simple de un polígono/multipolígono
const obtenerCentroide = (geometry) => {
  const coords = geometry.type === 'Polygon'
    ? geometry.coordinates[0]
    : geometry.coordinates[0][0];
  let sumLng = 0, sumLat = 0;
  coords.forEach(([lng, lat]) => {
    sumLng += lng;
    sumLat += lat;
  });
  return [sumLng / coords.length, sumLat / coords.length];
};

const coloniasBase = [];

raw.features.forEach((f) => {
  const props = f.properties;
  const nombreRaw = capitalizar(props.nom_asen || '');
  const tipo = (props.tipo || '').toLowerCase();

  let prefijo = '';
  if (tipo.includes('fracc')) prefijo = 'Fracc. ';
  else if (tipo.includes('colonia')) prefijo = 'Col. ';
  else if (tipo.includes('barrio')) prefijo = 'Barrio de ';

  const nombreFinal = nombreRaw.toLowerCase().startsWith(prefijo.toLowerCase().trim())
    ? nombreRaw
    : `${prefijo}${nombreRaw}`;

  const nombreLimpio = nombreFinal.trim();
  if (!nombreLimpio) return;

  // Guardamos el nombre formateado dentro del mismo GeoJSON para cruzarlo rápido en el mapa
  f.properties.nombreFormateado = nombreLimpio;

  const [lng, lat] = obtenerCentroide(f.geometry);
  const esEspecial1 = ESPECIALES_1.some((esp) =>
    nombreLimpio.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(esp)
  );

  coloniasBase.push({
    nombre: nombreLimpio,
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
    ...(esEspecial1 ? { zonaFija: 'ESPECIAL_1' } : {}),
  });
});

// Guardar GeoJSON actualizado con nombreFormateado
fs.writeFileSync(poligonosPath, JSON.stringify(raw));

// Eliminar duplicados para el catálogo base
const unicas = Array.from(new Map(coloniasBase.map((item) => [item.nombre, item])).values());

const contenidoTS = `import { ColoniaBase } from 'src/types/zoneCalculator';

export const COLONIAS_INEGI_CAMPECHE: ColoniaBase[] = ${JSON.stringify(unicas, null, 2)};
`;

fs.writeFileSync('src/utils/coloniasInegi.ts', contenidoTS);
console.log(`¡Listo! ${unicas.length} colonias exportadas y GeoJSON vinculado.`);
