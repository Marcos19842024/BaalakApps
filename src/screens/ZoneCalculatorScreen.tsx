import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Switch,
  Modal,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';
import MapView, { Marker, Circle, Geojson, MapPressEvent, Region } from 'react-native-maps';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import { point } from '@turf/helpers';
import supabase from 'src/utils/supabaseConfig';
import { RootStackParamList } from 'src/types/navigation';
import { SUCURSALES, SucursalType, CLINICA_COORDENADAS, calcularDistancia } from 'src/types/sucursal';
import {
  COLONIAS_BASE_CAMPECHE,
  CARGO_FUERA_HORARIO,
  LISTA_ZONAS_EDITABLES,
  calcularColoniaParaSucursal,
} from 'src/utils/coloniasData';
import { COLONIAS_INEGI_CAMPECHE } from 'src/utils/coloniasInegi';
import coloniasPoligonos from 'assets/colonias_poligonos.json';
import { botonFlotanteEstilo, stylesZoneCalculator } from 'src/styles/zoneCalculator';
import { ZonaId, ColoniaBase, ColoniaCalculada } from 'src/types/zoneCalculator';
import * as Location from 'expo-location';


type ZoneCalculatorRouteProp = RouteProp<RootStackParamList, 'ZoneCalculator'>;

const ADMIN_PASSWORD = '240608';
const STORAGE_OVERRIDES_KEY = '@baalak_zonas_overrides_v1';
const STORAGE_CUSTOM_COLONIAS_KEY = '@baalak_colonias_custom_v1';
const STORAGE_PRECIOS_KEY = '@baalak_zonas_precios_v1';
const RADIOS_METROS = [];

const normalizar = (texto: string): string =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const ZoneCalculatorScreen: React.FC = () => {
  const route = useRoute<ZoneCalculatorRouteProp>();
  const sucursalKey = (route.params?.sucursalKey as SucursalType) || 'BAALAK_CENTRAL';
  const sucursalNombre = SUCURSALES[sucursalKey] || SUCURSALES.BAALAK_CENTRAL;
  const origenClinica = CLINICA_COORDENADAS[sucursalKey] || CLINICA_COORDENADAS.BAALAK_CENTRAL;

  const mapRef = useRef<MapView | null>(null);

  const [busqueda, setBusqueda] = useState<string>('');
  const [nombreSeleccionado, setNombreSeleccionado] = useState<string | null>(null);
  const [pinTocado, setPinTocado] = useState<{ latitude: number; longitude: number } | null>(null);
  const [fueraDeHorario, setFueraDeHorario] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const [overrides, setOverrides] = useState<Record<string, ZonaId>>({});
  const [customColonias, setCustomColonias] = useState<ColoniaBase[]>([]);
  const [preciosCustom, setPreciosCustom] = useState<Partial<Record<ZonaId, number>>>({});

  const [showPasswordModal, setShowPasswordModal] = useState<boolean>(false);
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [accionPendiente, setAccionPendiente] = useState<'EDITAR' | 'AGREGAR' | 'PRECIOS' | null>(null);

  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [zonaTemporal, setZonaTemporal] = useState<ZonaId>('ZONA_1');

  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [nuevaColoniaNombre, setNuevaColoniaNombre] = useState<string>('');
  const [nuevaColoniaZona, setNuevaColoniaZona] = useState<ZonaId>('ZONA_1');

  const [showPricesModal, setShowPricesModal] = useState<boolean>(false);
  const [preciosEditando, setPreciosEditando] = useState<Record<ZonaId, string>>({} as Record<ZonaId, string>);

  const [mapaAmpliado, setMapaAmpliado] = useState<boolean>(false);
  const [cargandoGps, setCargandoGps] = useState<boolean>(false);
  const [regionActual, setRegionActual] = useState<Region>({
    latitude: origenClinica.latitude,
    longitude: origenClinica.longitude,
    latitudeDelta: 0.04,
    longitudeDelta: 0.04,
  });

  useEffect(() => {
    inicializarDatos();
  }, []);

  useEffect(() => {
    if (!supabase) return;

    const canalRealtime = supabase
      .channel('cambios-tarifas-zonas')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'zonas_precios' },
        (payload: any) => {
          if (payload.new?.zona_id) {
            setPreciosCustom((prev) => {
              const actualizado = {
                ...prev,
                [payload.new.zona_id]: Number(payload.new.precio),
              };
              AsyncStorage.setItem(STORAGE_PRECIOS_KEY, JSON.stringify(actualizado));
              return actualizado;
            });
            Toast.show({
              type: 'info',
              text1: 'Tarifa actualizada',
              text2: 'Sincronizado en vivo desde administración',
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'zonas_overrides' },
        () => {
          // Si editas o eliminas la zona de una colonia en la web, refresca el mapa
          sincronizarDesdeSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'colonias_custom' },
        () => {
          sincronizarDesdeSupabase();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canalRealtime);
    };
  }, []);

  const inicializarDatos = async () => {
    try {
      const [savedOverrides, savedCustom, savedPrecios] = await Promise.all([
        AsyncStorage.getItem(STORAGE_OVERRIDES_KEY),
        AsyncStorage.getItem(STORAGE_CUSTOM_COLONIAS_KEY),
        AsyncStorage.getItem(STORAGE_PRECIOS_KEY),
      ]);
      if (savedOverrides) setOverrides(JSON.parse(savedOverrides));
      if (savedCustom) setCustomColonias(JSON.parse(savedCustom));
      if (savedPrecios) setPreciosCustom(JSON.parse(savedPrecios));
    } catch (e) {
      console.error('Error leyendo caché local:', e);
    }
    await sincronizarDesdeSupabase();
  };

  const sincronizarDesdeSupabase = async () => {
    if (!supabase) return;
    try {
      setIsSyncing(true);
      const [resOverrides, resCustom, resPrecios] = await Promise.all([
        supabase.from('zonas_overrides').select('*'),
        supabase.from('colonias_custom').select('*'),
        supabase.from('zonas_precios').select('*'),
      ]);

      if (resOverrides.data) {
        const mapaOverrides: Record<string, ZonaId> = {};
        resOverrides.data.forEach((row: any) => {
          mapaOverrides[row.id] = row.zona_id as ZonaId;
        });
        setOverrides(mapaOverrides);
        await AsyncStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(mapaOverrides));
      }

      if (resCustom.data) {
        const listaCustom: ColoniaBase[] = resCustom.data.map((row: any) => ({
          nombre: row.nombre,
          lat: row.lat,
          lng: row.lng,
          zonaFija: row.zona_fija as ZonaId,
        }));
        setCustomColonias(listaCustom);
        await AsyncStorage.setItem(STORAGE_CUSTOM_COLONIAS_KEY, JSON.stringify(listaCustom));
      }

      if (resPrecios.data) {
        const mapaPrecios: Partial<Record<ZonaId, number>> = {};
        resPrecios.data.forEach((row: any) => {
          mapaPrecios[row.zona_id as ZonaId] = Number(row.precio);
        });
        setPreciosCustom(mapaPrecios);
        await AsyncStorage.setItem(STORAGE_PRECIOS_KEY, JSON.stringify(mapaPrecios));
      }
    } catch (error) {
      console.error('Error sincronizando con Supabase:', error);
    } finally {
      setIsSyncing(false);
    }
  };

  // Combinar catálogo INEGI (o base) + colonias personalizadas
  const catalogoBase = useMemo(() => {
    const base = COLONIAS_INEGI_CAMPECHE?.length > 0 ? COLONIAS_INEGI_CAMPECHE : COLONIAS_BASE_CAMPECHE;
    return [...base, ...customColonias];
  }, [customColonias]);

  const coloniasCalculadas = useMemo(() => {
    return catalogoBase.map((col) => {
      const overrideKey = `${sucursalKey}::${col.nombre}`;
      const zonaManual = overrides[overrideKey];
      return calcularColoniaParaSucursal(col, sucursalKey, zonaManual, preciosCustom);
    });
  }, [catalogoBase, sucursalKey, overrides, preciosCustom]);

  const filtradas = useMemo(() => {
    if (busqueda.trim() === '') return [];
    const term = normalizar(busqueda);
    return coloniasCalculadas
      .filter((c) => normalizar(c.nombre).includes(term))
      .sort((a, b) => a.km - b.km);
  }, [busqueda, coloniasCalculadas]);

  const seleccionada: ColoniaCalculada | null = useMemo(() => {
    if (!nombreSeleccionado) return null;
    return coloniasCalculadas.find((c) => c.nombre === nombreSeleccionado) || null;
  }, [nombreSeleccionado, coloniasCalculadas]);

  const total = seleccionada
    ? seleccionada.precio + (fueraDeHorario ? CARGO_FUERA_HORARIO : 0)
    : 0;

  const poligonoSeleccionadoGeoJson = useMemo(() => {
    if (!seleccionada || !coloniasPoligonos?.features) return null;
    const feat = (coloniasPoligonos as any).features.find(
      (f: any) => f.properties?.nombreFormateado === seleccionada.nombre
    );
    return feat ? { type: 'FeatureCollection', features: [feat] } : null;
  }, [seleccionada]);

  const destinoCoords = useMemo(() => {
    if (pinTocado) return pinTocado;
    if (!seleccionada) return null;
    const base = catalogoBase.find((c) => c.nombre === seleccionada.nombre);
    return base ? { latitude: base.lat, longitude: base.lng } : null;
  }, [seleccionada, pinTocado, catalogoBase]);

  const seleccionarColoniaDeLista = (nombre: string) => {
    setPinTocado(null);
    setNombreSeleccionado(nombre);
    setBusqueda(nombre);
    setRegionActual

    const base = catalogoBase.find((c) => c.nombre === nombre);
    if (base && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: base.lat,
          longitude: base.lng,
          latitudeDelta: 0.025,
          longitudeDelta: 0.025,
        },
        450
      );
    }
  };

  // Acercar (+) o Alejar (-) manteniendo el centro actual
  const cambiarZoom = (factor: number) => {
    const nuevaRegion: Region = {
      ...regionActual,
      latitudeDelta: Math.min(Math.max(regionActual.latitudeDelta * factor, 0.003), 0.5),
      longitudeDelta: Math.min(Math.max(regionActual.longitudeDelta * factor, 0.003), 0.5),
    };
    setRegionActual(nuevaRegion);
    mapRef.current?.animateToRegion(nuevaRegion, 250);
  };

  // Centrar la cámara en el GPS actual (solo vista, sin cotizar)
  const centrarEnMiUbicacion = async () => {
    try {
      setCargandoGps(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permiso denegado', 'Activa los permisos de ubicación para usar el GPS.');
        return;
      }

      const posicion = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = posicion.coords;
      const nuevaRegion: Region = {
        latitude,
        longitude,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      };

      setRegionActual(nuevaRegion);
      mapRef.current?.animateToRegion(nuevaRegion, 500);
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error GPS', text2: 'No se pudo obtener tu ubicación' });
    } finally {
      setCargandoGps(false);
    }
  };

  // 2. Volver a centrar la vista en la clínica de salida
  const centrarEnClinica = () => {
    const regionClinica: Region = {
      latitude: origenClinica.latitude,
      longitude: origenClinica.longitude,
      latitudeDelta: 0.04,
      longitudeDelta: 0.04,
    };
    setRegionActual(regionClinica);
    mapRef.current?.animateToRegion(regionClinica, 450);
  };

  const manejarToqueMapa = (e: MapPressEvent) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    setPinTocado({ latitude, longitude });

    const punto = point([longitude, latitude]);
    const poligonoEncontrado = (coloniasPoligonos as any)?.features?.find((feat: any) =>
      booleanPointInPolygon(punto, feat)
    );

    if (poligonoEncontrado?.properties?.nombreFormateado) {
      const nombreCol = poligonoEncontrado.properties.nombreFormateado;
      setNombreSeleccionado(nombreCol);
      setBusqueda(nombreCol);
      return;
    }

    let masCercana: ColoniaCalculada | null = null;
    let minDist = Infinity;

    catalogoBase.forEach((col) => {
      const d = calcularDistancia({ latitude, longitude }, { latitude: col.lat, longitude: col.lng });
      if (d < minDist) {
        minDist = d;
        masCercana = coloniasCalculadas.find((c) => c.nombre === col.nombre) || null;
      }
    });

    if (masCercana) {
      setNombreSeleccionado((masCercana as ColoniaCalculada).nombre);
      setBusqueda((masCercana as ColoniaCalculada).nombre);
    }
  };

  const solicitarAutorizacion = (accion: 'EDITAR' | 'AGREGAR' | 'PRECIOS') => {
    setPasswordInput('');
    setAccionPendiente(accion);
    setShowPasswordModal(true);
  };

  const verificarPassword = () => {
    if (passwordInput === ADMIN_PASSWORD) {
      setShowPasswordModal(false);
      setPasswordInput('');
      if (accionPendiente === 'EDITAR' && seleccionada) {
        setZonaTemporal(seleccionada.zonaId);
        setShowEditModal(true);
      } else if (accionPendiente === 'AGREGAR') {
        setShowAddModal(true);
      } else if (accionPendiente === 'PRECIOS') {
        const iniciales: Record<string, string> = {};
        LISTA_ZONAS_EDITABLES.forEach((z) => {
          iniciales[z.id] = String(preciosCustom[z.id] ?? z.precio);
        });
        setPreciosEditando(iniciales as Record<ZonaId, string>);
        setShowPricesModal(true);
      }
      setAccionPendiente(null);
    } else {
      Toast.show({ type: 'error', text1: 'Acceso denegado', text2: 'Contraseña incorrecta' });
      setPasswordInput('');
    }
  };

  const guardarEdicionZona = async () => {
    if (!seleccionada) return;
    const overrideKey = `${sucursalKey}::${seleccionada.nombre}`;
    try {
      const nuevosOverrides = { ...overrides, [overrideKey]: zonaTemporal };
      setOverrides(nuevosOverrides);
      await AsyncStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(nuevosOverrides));
      setShowEditModal(false);

      if (supabase) {
        await supabase.from('zonas_overrides').upsert({
          id: overrideKey,
          sucursal_key: sucursalKey,
          colonia_nombre: seleccionada.nombre,
          zona_id: zonaTemporal,
          updated_at: new Date().toISOString(),
        });
      }
      Toast.show({ type: 'success', text1: 'Zona actualizada', text2: 'Sincronizada en la nube' });
    } catch (error) {
      Toast.show({ type: 'info', text1: 'Guardado localmente' });
    }
  };

  const restablecerZonaAutomatica = async () => {
    if (!seleccionada) return;
    const overrideKey = `${sucursalKey}::${seleccionada.nombre}`;
    try {
      const nuevosOverrides = { ...overrides };
      delete nuevosOverrides[overrideKey];
      setOverrides(nuevosOverrides);
      await AsyncStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(nuevosOverrides));
      setShowEditModal(false);

      if (supabase) {
        await supabase.from('zonas_overrides').delete().eq('id', overrideKey);
      }
      Toast.show({ type: 'info', text1: 'Zona restablecida a cálculo automático' });
    } catch (error) {
      console.error(error);
    }
  };

  const guardarNuevaColonia = async () => {
    const nombreLimpio = nuevaColoniaNombre.trim();
    if (!nombreLimpio) {
      Alert.alert('Atención', 'Escribe el nombre de la colonia.');
      return;
    }
    const existe = coloniasCalculadas.some((c) => normalizar(c.nombre) === normalizar(nombreLimpio));
    if (existe) {
      Alert.alert('Duplicado', 'Esa colonia ya existe en el listado.');
      return;
    }

    try {
      const latNueva = pinTocado?.latitude ?? origenClinica.latitude;
      const lngNueva = pinTocado?.longitude ?? origenClinica.longitude;

      const nuevaBase: ColoniaBase = {
        nombre: nombreLimpio,
        lat: latNueva,
        lng: lngNueva,
        zonaFija: nuevaColoniaZona,
      };
      const listaActualizada = [...customColonias, nuevaBase];
      setCustomColonias(listaActualizada);
      await AsyncStorage.setItem(STORAGE_CUSTOM_COLONIAS_KEY, JSON.stringify(listaActualizada));

      const overrideKey = `${sucursalKey}::${nombreLimpio}`;
      const nuevosOverrides = { ...overrides, [overrideKey]: nuevaColoniaZona };
      setOverrides(nuevosOverrides);
      await AsyncStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(nuevosOverrides));

      setNuevaColoniaNombre('');
      setShowAddModal(false);
      setBusqueda(nombreLimpio);
      setNombreSeleccionado(nombreLimpio);

      if (supabase) {
        await Promise.all([
          supabase.from('colonias_custom').upsert({
            nombre: nombreLimpio,
            lat: latNueva,
            lng: lngNueva,
            zona_fija: nuevaColoniaZona,
          }),
          supabase.from('zonas_overrides').upsert({
            id: overrideKey,
            sucursal_key: sucursalKey,
            colonia_nombre: nombreLimpio,
            zona_id: nuevaColoniaZona,
            updated_at: new Date().toISOString(),
          }),
        ]);
      }
      Toast.show({ type: 'success', text1: 'Colonia agregada y sincronizada' });
    } catch (error) {
      Toast.show({ type: 'info', text1: 'Guardada localmente' });
    }
  };

  const guardarPreciosZonas = async () => {
    try {
      const nuevosPrecios: Partial<Record<ZonaId, number>> = {};
      const filasUpsert: any[] = [];

      LISTA_ZONAS_EDITABLES.forEach((z) => {
        const valorNumerico = parseInt(preciosEditando[z.id], 10);
        const precioFinal = !isNaN(valorNumerico) && valorNumerico > 0 ? valorNumerico : z.precio;
        nuevosPrecios[z.id] = precioFinal;
        filasUpsert.push({
          zona_id: z.id,
          precio: precioFinal,
          updated_at: new Date().toISOString(),
        });
      });

      setPreciosCustom(nuevosPrecios);
      await AsyncStorage.setItem(STORAGE_PRECIOS_KEY, JSON.stringify(nuevosPrecios));
      setShowPricesModal(false);

      if (supabase) {
        await supabase.from('zonas_precios').upsert(filasUpsert);
      }
      Toast.show({ type: 'success', text1: 'Tarifas actualizadas y sincronizadas' });
    } catch (error) {
      Toast.show({ type: 'info', text1: 'Guardado localmente' });
    }
  };

  return (
    <View style={stylesZoneCalculator.container}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={stylesZoneCalculator.sucursalBanner}>
          <View style={stylesZoneCalculator.sucursalInfo}>
            <MaterialCommunityIcons name="hospital-building" size={20} color="#006064" />
            <Text style={stylesZoneCalculator.sucursalText} numberOfLines={1}>
              Salida: {sucursalNombre}
            </Text>
            {isSyncing && <ActivityIndicator size="small" color="#05aaca" style={{ marginRight: 6 }} />}
          </View>

          <TouchableOpacity
            style={[stylesZoneCalculator.addButton, { marginRight: 6, backgroundColor: '#2f3640' }]}
            onPress={() => solicitarAutorizacion('PRECIOS')}
          >
            <Ionicons name="pricetag" size={14} color="#fff" />
            <Text style={stylesZoneCalculator.addButtonText}>Precios</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={stylesZoneCalculator.addButton}
            onPress={() => solicitarAutorizacion('AGREGAR')}
          >
            <Ionicons name="add" size={16} color="#fff" />
            <Text style={stylesZoneCalculator.addButtonText}>Nueva</Text>
          </TouchableOpacity>
        </View>

        <Text style={stylesZoneCalculator.label}>Buscar Colonia o Tocar el Mapa</Text>

        <View style={stylesZoneCalculator.inputContainer}>
          <View style={{ marginRight: 8 }}>
            <Ionicons name="search" size={20} color="#7f8c8d" />
          </View>
          <TextInput
            style={stylesZoneCalculator.input}
            placeholder="Ej. Santa Ana, Prado, Lerma, Kalá..."
            value={busqueda}
            onChangeText={(texto) => {
              setBusqueda(texto);
              setNombreSeleccionado(null);
            }}
          />
          {busqueda.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setBusqueda('');
                setNombreSeleccionado(null);
                setPinTocado(null);
              }}
            >
              <Ionicons name="close-circle" size={20} color="#95a5a6" />
            </TouchableOpacity>
          )}
        </View>

        {!seleccionada && filtradas.length > 0 && (
          <View style={stylesZoneCalculator.listaSugerencias}>
            {filtradas.slice(0, 8).map((item) => (
              <TouchableOpacity
                key={item.nombre}
                style={stylesZoneCalculator.opcionItem}
                onPress={() => seleccionarColoniaDeLista(item.nombre)}
              >
                <Text style={stylesZoneCalculator.opcionNombre}>{item.nombre}</Text>
                <View style={stylesZoneCalculator.opcionMeta}>
                  <Text style={stylesZoneCalculator.opcionZona}>{item.zonaNombre}</Text>
                  <Text style={stylesZoneCalculator.opcionKm}>~{item.km} km</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Mapa Interactivo con Polígonos y Anillos de Distancia */}
        <View
          style={{
            height: mapaAmpliado ? 520 : 340,
            borderRadius: 12,
            overflow: 'hidden',
            marginTop: 12,
            borderWidth: 1,
            borderColor: '#dcdde1',
            position: 'relative',
          }}
        >
          <MapView
            ref={mapRef}
            style={{ flex: 1 }}
            initialRegion={regionActual}
            onRegionChangeComplete={(reg) => setRegionActual(reg)}
            showsUserLocation={true}
            showsMyLocationButton={false}
            onPress={manejarToqueMapa}
          >
            {coloniasPoligonos && (
              <Geojson
                geojson={coloniasPoligonos as any}
                strokeColor="rgba(5, 170, 202, 0.28)"
                fillColor="rgba(5, 170, 202, 0.03)"
                strokeWidth={1}
              />
            )}

            {poligonoSeleccionadoGeoJson && (
              <Geojson
                geojson={poligonoSeleccionadoGeoJson as any}
                strokeColor="#27ae60"
                fillColor="rgba(39, 174, 96, 0.25)"
                strokeWidth={2}
              />
            )}

            {RADIOS_METROS.map((radio) => (
              <Circle
                key={radio}
                center={origenClinica}
                radius={radio}
                strokeColor="rgba(0, 96, 100, 0.25)"
                fillColor="transparent"
                strokeWidth={1}
              />
            ))}

            <Marker
              coordinate={origenClinica}
              title={sucursalNombre}
              description="Punto de salida"
              pinColor="#006064"
            />

            {destinoCoords && (
              <Marker
                coordinate={destinoCoords}
                title={seleccionada?.nombre || 'Destino'}
                description={seleccionada ? `${seleccionada.zonaNombre} • $${total} MXN` : ''}
                pinColor="#27ae60"
              />
            )}
          </MapView>

          {/* Botón superior izquierdo: Ampliar / Reducir altura del mapa */}
          <TouchableOpacity
            onPress={() => setMapaAmpliado((prev) => !prev)}
            style={{
              position: 'absolute',
              top: 10,
              left: 10,
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 8,
              flexDirection: 'row',
              alignItems: 'center',
              elevation: 4,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.2,
              shadowRadius: 2,
            }}
          >
            <Ionicons name={mapaAmpliado ? 'contract' : 'expand'} size={16} color="#006064" />
            <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#006064', marginLeft: 4 }}>
              {mapaAmpliado ? 'Reducir' : 'Ampliar'}
            </Text>
          </TouchableOpacity>

          {/* Controles derechos: Zoom (+ / -), Clínica y Centrar GPS */}
          <View style={{ position: 'absolute', right: 10, bottom: 14, gap: 8 }}>
            {/* Acercar (+) */}
            <TouchableOpacity
              onPress={() => cambiarZoom(0.5)}
              style={botonFlotanteEstilo}
            >
              <Ionicons name="add" size={22} color="#2f3640" />
            </TouchableOpacity>

            {/* Alejar (-) */}
            <TouchableOpacity
              onPress={() => cambiarZoom(2)}
              style={botonFlotanteEstilo}
            >
              <Ionicons name="remove" size={22} color="#2f3640" />
            </TouchableOpacity>

            {/* Centrar en la Clínica */}
            <TouchableOpacity
              onPress={centrarEnClinica}
              style={[botonFlotanteEstilo, { backgroundColor: '#006064' }]}
            >
              <MaterialCommunityIcons name="hospital-building" size={20} color="#ffffff" />
            </TouchableOpacity>

            {/* Centrar en GPS */}
            <TouchableOpacity
              onPress={centrarEnMiUbicacion}
              disabled={cargandoGps}
              style={[botonFlotanteEstilo, { backgroundColor: '#05aaca' }]}
            >
              {cargandoGps ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Ionicons name="locate" size={20} color="#ffffff" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {seleccionada && (
          <View style={[stylesZoneCalculator.cardResultado, { marginBottom: 30 }]}>
            <Text style={stylesZoneCalculator.coloniaTitulo}>{seleccionada.nombre}</Text>
            <Text style={stylesZoneCalculator.distanciaSub}>
              Distancia aprox. desde clínica: {seleccionada.km} km
            </Text>

            {/* Badge de tiempo estimado ida y vuelta con tolerancia */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#f1f2f6',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 8,
                marginTop: 8,
              }}
            >
              <Ionicons name="time-outline" size={16} color="#006064" />
              <Text style={{ fontSize: 13, color: '#2f3640', fontWeight: '600', marginLeft: 6 }}>
                Tiempo total estimado: ~{seleccionada.tiempoTotalMin} min
              </Text>
            </View>
            <Text style={{ fontSize: 11, color: '#7f8c8d', marginTop: 3 }}>
              ({seleccionada.tiempoIdaMin} min ida + {seleccionada.tiempoIdaMin} min vuelta + 10 min tolerancia entrega/recepción)
            </Text>
            <View style={stylesZoneCalculator.zonaRow}>
              <View style={stylesZoneCalculator.badgeZona}>
                <Text style={stylesZoneCalculator.textoZona}>{seleccionada.zonaNombre}</Text>
              </View>
              <TouchableOpacity
                style={stylesZoneCalculator.editZonaBtn}
                onPress={() => solicitarAutorizacion('EDITAR')}
              >
                <Ionicons name="pencil" size={14} color="#2f3640" />
                <Text style={stylesZoneCalculator.editZonaText}>Editar zona</Text>
              </TouchableOpacity>
            </View>

            {seleccionada.editadaManualmente && (
              <Text style={stylesZoneCalculator.manualTag}>
                ✎ Zona ajustada manualmente (sincronizada)
              </Text>
            )}

            <Text style={stylesZoneCalculator.precioTotal}>${total} MXN</Text>
            {fueraDeHorario && (
              <Text style={stylesZoneCalculator.desgloseTexto}>
                Tarifa base ${seleccionada.precio} + ${CARGO_FUERA_HORARIO} tiempo extra
              </Text>
            )}

            {seleccionada.condicion && (
              <View style={stylesZoneCalculator.alertaBox}>
                <Text style={stylesZoneCalculator.alertaTexto}>⚠️ {seleccionada.condicion}</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Modales intactos */}
      <Modal visible={showEditModal} transparent animationType="fade">
        <View style={stylesZoneCalculator.modalOverlay}>
          <View style={stylesZoneCalculator.modalContent}>
            <Text style={stylesZoneCalculator.modalTitle}>Editar Zona</Text>
            <Text style={stylesZoneCalculator.modalSubtitle}>
              {seleccionada?.nombre} (desde {sucursalNombre})
            </Text>
            <ScrollView>
              {LISTA_ZONAS_EDITABLES.map((z) => (
                <TouchableOpacity
                  key={z.id}
                  style={[
                    stylesZoneCalculator.zonaOptionBtn,
                    zonaTemporal === z.id && stylesZoneCalculator.zonaOptionSelected,
                  ]}
                  onPress={() => setZonaTemporal(z.id)}
                >
                  <Text style={stylesZoneCalculator.zonaOptionName}>{z.nombre}</Text>
                  <Text style={stylesZoneCalculator.zonaOptionPrice}>
                    ${preciosCustom[z.id] ?? z.precio}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={stylesZoneCalculator.modalActions}>
              {seleccionada?.editadaManualmente && (
                <TouchableOpacity style={stylesZoneCalculator.btnSecundario} onPress={restablecerZonaAutomatica}>
                  <Text style={stylesZoneCalculator.btnSecundarioText}>Automática</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={stylesZoneCalculator.btnSecundario} onPress={() => setShowEditModal(false)}>
                <Text style={stylesZoneCalculator.btnSecundarioText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={stylesZoneCalculator.btnPrimario} onPress={guardarEdicionZona}>
                <Text style={stylesZoneCalculator.btnPrimarioText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showAddModal} transparent animationType="fade">
        <View style={stylesZoneCalculator.modalOverlay}>
          <View style={stylesZoneCalculator.modalContent}>
            <Text style={stylesZoneCalculator.modalTitle}>Agregar Nueva Colonia</Text>
            <Text style={stylesZoneCalculator.modalSubtitle}>Se sincronizará para {sucursalNombre}</Text>
            <TextInput
              style={stylesZoneCalculator.modalInput}
              placeholder="Nombre de la colonia o fraccionamiento"
              value={nuevaColoniaNombre}
              onChangeText={setNuevaColoniaNombre}
            />
            <ScrollView>
              {LISTA_ZONAS_EDITABLES.map((z) => (
                <TouchableOpacity
                  key={z.id}
                  style={[
                    stylesZoneCalculator.zonaOptionBtn,
                    nuevaColoniaZona === z.id && stylesZoneCalculator.zonaOptionSelected,
                  ]}
                  onPress={() => setNuevaColoniaZona(z.id)}
                >
                  <Text style={stylesZoneCalculator.zonaOptionName}>{z.nombre}</Text>
                  <Text style={stylesZoneCalculator.zonaOptionPrice}>
                    ${preciosCustom[z.id] ?? z.precio}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={stylesZoneCalculator.modalActions}>
              <TouchableOpacity style={stylesZoneCalculator.btnSecundario} onPress={() => setShowAddModal(false)}>
                <Text style={stylesZoneCalculator.btnSecundarioText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={stylesZoneCalculator.btnPrimario} onPress={guardarNuevaColonia}>
                <Text style={stylesZoneCalculator.btnPrimarioText}>Agregar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showPricesModal} transparent animationType="fade">
        <View style={stylesZoneCalculator.modalOverlay}>
          <View style={stylesZoneCalculator.modalContent}>
            <Text style={stylesZoneCalculator.modalTitle}>Editar Tarifas por Zona</Text>
            <Text style={stylesZoneCalculator.modalSubtitle}>Aplica a todas las sucursales</Text>
            <ScrollView>
              {LISTA_ZONAS_EDITABLES.map((z) => (
                <View key={z.id} style={[stylesZoneCalculator.zonaOptionBtn, { paddingVertical: 8 }]}>
                  <Text style={[stylesZoneCalculator.zonaOptionName, { flex: 1 }]}>{z.nombre}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontWeight: 'bold', marginRight: 4, color: '#27ae60' }}>$</Text>
                    <TextInput
                      style={{
                        borderWidth: 1,
                        borderColor: '#dcdde1',
                        borderRadius: 6,
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        width: 75,
                        textAlign: 'right',
                        fontWeight: 'bold',
                      }}
                      keyboardType="numeric"
                      value={preciosEditando[z.id] || ''}
                      onChangeText={(val) => setPreciosEditando((prev) => ({ ...prev, [z.id]: val }))}
                    />
                  </View>
                </View>
              ))}
            </ScrollView>
            <View style={stylesZoneCalculator.modalActions}>
              <TouchableOpacity style={stylesZoneCalculator.btnSecundario} onPress={() => setShowPricesModal(false)}>
                <Text style={stylesZoneCalculator.btnSecundarioText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={stylesZoneCalculator.btnPrimario} onPress={guardarPreciosZonas}>
                <Text style={stylesZoneCalculator.btnPrimarioText}>Guardar Tarifas</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showPasswordModal} transparent animationType="fade">
        <View style={stylesZoneCalculator.modalOverlay}>
          <View style={stylesZoneCalculator.modalContent}>
            <Text style={stylesZoneCalculator.modalTitle}>Acceso Administrador</Text>
            <Text style={stylesZoneCalculator.modalSubtitle}>Ingresa la contraseña para continuar</Text>
            <TextInput
              style={stylesZoneCalculator.modalInput}
              placeholder="Contraseña"
              secureTextEntry
              keyboardType="numeric"
              value={passwordInput}
              onChangeText={setPasswordInput}
              autoFocus
            />
            <View style={stylesZoneCalculator.modalActions}>
              <TouchableOpacity style={stylesZoneCalculator.btnSecundario} onPress={() => setShowPasswordModal(false)}>
                <Text style={stylesZoneCalculator.btnSecundarioText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={stylesZoneCalculator.btnPrimario} onPress={verificarPassword}>
                <Text style={stylesZoneCalculator.btnPrimarioText}>Autorizar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Toast />
    </View>
  );
};