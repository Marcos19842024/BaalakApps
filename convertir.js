const fs = require('fs');

const raw = JSON.parse(fs.readFileSync('colonias_puntos.json', 'utf8'));

// Localidades que en tu app tienen tarifa fija ESPECIAL_1
const ESPECIALES_1 = ['imi', 'hampolol', 'mar azul', 'lerma', 'kila'];

// Función para pasar de "SANTA ANA" a "Santa Ana" respetando preposiciones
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

const colonias = raw.features
  .map((f) => {
    const props = f.properties;
    const nombreRaw = capitalizar(props.nom_asen || '');
    const tipo = (props.tipo || '').toLowerCase();
    const [lng, lat] = f.geometry.coordinates;

    let prefijo = '';
    if (tipo.includes('fracc')) prefijo = 'Fracc. ';
    else if (tipo.includes('colonia')) prefijo = 'Col. ';
    else if (tipo.includes('barrio')) prefijo = 'Barrio de ';

    const nombreFinal = nombreRaw.toLowerCase().startsWith(prefijo.toLowerCase().trim())
      ? nombreRaw
      : `${prefijo}${nombreRaw}`;

    const nombreLimpio = nombreFinal.trim();
    const esEspecial1 = ESPECIALES_1.some((esp) =>
      nombreLimpio.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(esp)
    );

    return {
      nombre: nombreLimpio,
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
      ...(esEspecial1 ? { zonaFija: 'ESPECIAL_1' } : {}),
    };
  })
  .filter((c) => c.nombre !== '');

// Eliminar duplicados exactos
const unicas = Array.from(new Map(colonias.map((item) => [item.nombre, item])).values());

const contenidoTS = `import { ColoniaBase } from 'src/types/zoneCalculator';

export const COLONIAS_BASE_CAMPECHE: ColoniaBase[] = ${JSON.stringify(unicas, null, 2)};
`;

fs.writeFileSync('colonias_generadas.ts', contenidoTS);
console.log(`¡Listo! Se exportaron ${unicas.length} colonias en colonias_generadas.ts`);
