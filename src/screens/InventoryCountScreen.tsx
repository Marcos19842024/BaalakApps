import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    FlatList,
    TextInput,
    Modal,
    Vibration,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Toast from 'react-native-toast-message';
import supabase from 'src/utils/supabaseConfig';
import { stylesinventoryCount } from 'src/styles/inventoryCount';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const InventoryCountScreen = () => {
    const [permission, requestPermission] = useCameraPermissions();
    const [sesiones, setSesiones] = useState<any[]>([]);
    const [sesionId, setSesionId] = useState<string | null>(null);
    const [lineas, setLineas] = useState<any[]>([]);
    const [busqueda, setBusqueda] = useState('');
    const [cargando, setCargando] = useState(false);
    const [escaneando, setEscaneando] = useState(false);
    const [ultimoLeido, setUltimoLeido] = useState('');
    const bloqueoRef = useRef(false);

    // Modal de edición manual (cantidad múltiple, vincular CB u observaciones)
    const [itemEdit, setItemEdit] = useState<any | null>(null);
    const [cantManual, setCantManual] = useState('');
    const [cbManual, setCbManual] = useState('');
    const [obsManual, setObsManual] = useState('');
    const insets = useSafeAreaInsets();

    useEffect(() => {
        cargarSesiones();
    }, []);

    const cargarSesiones = async () => {
        setCargando(true);
        const { data, error } = await supabase
        .from('conteo_sesiones')
        .select('*')
        .order('creado_en', { ascending: false });

        if (error) {
            Toast.show({ type: 'error', text1: 'Error', text2: error.message });
            setCargando(false);
            return;
        }

        setSesiones(data || []);
        if (data && data.length > 0) {
        const idObjetivo = sesionId && data.some((s) => s.id === sesionId) ? sesionId : data[0].id;
        await seleccionarSesion(idObjetivo);
        } else {
        setSesionId(null);
        setLineas([]);
        }
        setCargando(false);
    };

    const seleccionarSesion = async (id: string) => {
        setSesionId(id);
        setCargando(true);
        const { data, error } = await supabase
        .from('conteo_lineas')
        .select('*')
        .eq('sesion_id', id)
        .order('linea_excel', { ascending: true });

        if (!error) setLineas(data || []);
        setCargando(false);
    };

    const alDetectarCodigo = async ({ data: rawCode }: { data: string }) => {
        if (bloqueoRef.current || !sesionId) return;
        bloqueoRef.current = true;
        setTimeout(() => { bloqueoRef.current = false; }, 1400);

        const code = rawCode.trim();
        const matches = lineas.filter((l) => l.codigo_barras === code || l.codigo === code);

        if (matches.length === 0) {
            Vibration.vibrate([0, 90, 80, 90]);
            setUltimoLeido(`No encontrado en lista: ${code}`);
            Toast.show({ type: 'error', text1: 'Código no encontrado', text2: `No está en esta lista: ${code}` });
            return;
        }

        if (matches.length > 1) {
            Vibration.vibrate(60);
            Alert.alert(
                matches[0].descripcion,
                'Este producto tiene varios lotes. Elige cuál estás contando:',
                matches.map((op) => ({
                    text: `Lote: ${op.lote || 'Sin lote'} · Cad: ${op.caducidad || 'N/A'} (Llevas: ${op.cantidad_inventario})`,
                    onPress: () => sumarUnidad(op),
                }))
            );
            return;
        }

        await sumarUnidad(matches[0]);
    };

    const sumarUnidad = async (linea: any) => {
        const nuevaCant = Number(linea.cantidad_inventario || 0) + 1;
        Vibration.vibrate(70);
        setUltimoLeido(`+1 → ${linea.descripcion} (Total: ${nuevaCant})`);

        setLineas((prev) =>
            prev.map((item) =>
                item.id === linea.id ? { ...item, cantidad_inventario: nuevaCant, contado: 1 } : item
            )
        );

        await supabase
        .from('conteo_lineas')
        .update({ cantidad_inventario: nuevaCant, contado: 1 })
        .eq('id', linea.id);
    };

    const abrirEdicion = (item: any) => {
        setItemEdit(item);
        setCantManual(item.contado === 1 ? String(item.cantidad_inventario) : '');
        setCbManual(item.codigo_barras || '');
        setObsManual(item.observaciones || '');
    };

    const guardarEdicionManual = async () => {
        if (!itemEdit) return;
        const nuevaCant = parseFloat(cantManual.replace(',', '.')) || 0;
        const cbLimpio = cbManual.trim();
        const obsLimpia = obsManual.trim();

        setLineas((prev) =>
            prev.map((l) =>
                l.id === itemEdit.id
                ? {
                    ...l,
                    cantidad_inventario: nuevaCant,
                    codigo_barras: cbLimpio || l.codigo_barras,
                    observaciones: obsLimpia,
                    contado: 1,
                    }
                : l
            )
        );

        await supabase
        .from('conteo_lineas')
        .update({
            cantidad_inventario: nuevaCant,
            codigo_barras: cbLimpio || itemEdit.codigo_barras,
            observaciones: obsLimpia,
            contado: 1,
        })
        .eq('id', itemEdit.id);

        Toast.show({ type: 'success', text1: 'Guardado', text2: `${itemEdit.descripcion}: ${nuevaCant}` });
        setItemEdit(null);
    };

    const lineasFiltradas = lineas.filter((l) => {
        const q = busqueda.trim().toLowerCase();
        if (!q) return true;
        return (
            l.descripcion.toLowerCase().includes(q) ||
            l.codigo.toLowerCase().includes(q) ||
            (l.codigo_barras || '').toLowerCase().includes(q)
        );
    });

    const contadosCount = lineas.filter((l) => l.contado === 1).length;

    return (
        <View style={stylesinventoryCount.container}>
            {/* Barra de sesiones activas + refrescar */}
            <View style={stylesinventoryCount.topRow}>
                <FlatList
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    data={sesiones}
                    keyExtractor={(s) => s.id}
                    renderItem={({ item: s }) => (
                        <TouchableOpacity
                            onPress={() => seleccionarSesion(s.id)}
                            style={[stylesinventoryCount.chipSesion, sesionId === s.id && stylesinventoryCount.chipSesionActiva]}
                        >
                            <Text style={[stylesinventoryCount.chipTexto, sesionId === s.id && stylesinventoryCount.chipTextoActivo]}>
                                {s.nombre}
                            </Text>
                        </TouchableOpacity>
                    )}
                    ListEmptyComponent={
                        <Text style={stylesinventoryCount.emptyText}>Sin listas enviadas desde VetSuite Web</Text>
                    }
                />
                <TouchableOpacity onPress={cargarSesiones} style={stylesinventoryCount.btnRefresh}>
                    <MaterialIcons name="refresh" size={22} color="#05aaca" />
                </TouchableOpacity>
            </View>

            {sesionId && (
                <>
                    {/* Botón Escáner Nativo + Avance */}
                    <View style={stylesinventoryCount.actionRow}>
                        <TouchableOpacity
                            onPress={async () => {
                                if (!permission?.granted) {
                                    const res = await requestPermission();
                                    if (!res.granted) return;
                                }
                                setEscaneando(!escaneando);
                            }}
                            style={[stylesinventoryCount.btnScan, { backgroundColor: escaneando ? '#d63939' : '#05aaca' }]}
                        >
                            <MaterialIcons name={escaneando ? 'close' : 'qr-code-scanner'} size={20} color="#fff" />
                            <Text style={stylesinventoryCount.btnScanText}>
                                {escaneando ? 'Cerrar Escáner' : 'Escanear Código'}
                            </Text>
                        </TouchableOpacity>

                        <View style={stylesinventoryCount.badgeAvance}>
                            <Text style={stylesinventoryCount.badgeAvanceText}>
                                {contadosCount} / {lineas.length}
                            </Text>
                        </View>
                    </View>

                    {escaneando && (
                        <View style={stylesinventoryCount.cameraBox}>
                            <CameraView
                                style={{ flex: 1 }}
                                facing="back"
                                barcodeScannerSettings={{
                                    barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39'],
                                }}
                                onBarcodeScanned={alDetectarCodigo}
                            />
                        </View>
                    )}

                    {!!ultimoLeido && (
                        <View style={stylesinventoryCount.feedbackBar}>
                            <Text style={stylesinventoryCount.feedbackText}>{ultimoLeido}</Text>
                        </View>
                    )}

                    <TextInput
                        style={stylesinventoryCount.searchInput}
                        placeholder="Buscar producto, código o código de barras..."
                        value={busqueda}
                        onChangeText={setBusqueda}
                    />

                    {cargando ? (
                        <ActivityIndicator size="large" color="#05aaca" style={{ marginTop: 20 }} />
                    ) : (
                        <FlatList
                            data={lineasFiltradas}
                            keyExtractor={(item) => String(item.id)}
                            contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) + 70 }}
                            renderItem={({ item }) => {
                                const dif = item.contado === 1 ? item.cantidad_inventario - item.stock_inicial : 0;
                                return (
                                    <TouchableOpacity
                                        onPress={() => abrirEdicion(item)}
                                        style={[stylesinventoryCount.cardItem, item.contado === 1 && stylesinventoryCount.cardItemContado]}
                                    >
                                        <View style={{ flex: 1, paddingRight: 8 }}>
                                            <Text style={stylesinventoryCount.itemTitle}>{item.descripcion}</Text>
                                            <Text style={stylesinventoryCount.itemSub}>
                                                Cód: {item.codigo} · CB: {item.codigo_barras || 'Sin CB'}
                                                {item.lote ? ` · Lote: ${item.lote}` : ''}
                                            </Text>
                                            {!!item.caducidad && (
                                                <Text style={stylesinventoryCount.itemCad}>Caducidad: {item.caducidad}</Text>
                                            )}
                                        </View>
                                        <View style={{ alignItems: 'flex-end', justifyContent: 'center' }}>
                                            <Text style={stylesinventoryCount.itemFisico}>
                                                {item.contado === 1 ? item.cantidad_inventario : '-'}
                                            </Text>
                                            <Text style={stylesinventoryCount.itemQvet}>QVET: {item.stock_inicial}</Text>
                                            {item.contado === 1 && (
                                                <Text style={{ fontSize: 11, fontWeight: 'bold', color: dif === 0 ? '#10B981' : '#EF4444' }}>
                                                    Dif: {dif > 0 ? `+${dif}` : dif}
                                                </Text>
                                            )}
                                        </View>
                                    </TouchableOpacity>
                                );
                            }}
                        />
                    )}
                </>
            )}

            {/* Modal Edición Rápida (Cantidad múltiple / Vincular CB) */}
            <Modal visible={!!itemEdit} transparent animationType="slide" onRequestClose={() => setItemEdit(null)}>
                <View style={stylesinventoryCount.modalOverlay}>
                    <View style={stylesinventoryCount.modalCard}>
                        <Text style={stylesinventoryCount.modalTitle}>{itemEdit?.descripcion}</Text>
                        <Text style={stylesinventoryCount.modalSub}>Stock teórico QVET: {itemEdit?.stock_inicial}</Text>

                        <Text style={stylesinventoryCount.label}>Cantidad física total</Text>
                        <TextInput
                            style={stylesinventoryCount.input}
                            keyboardType="numeric"
                            value={cantManual}
                            onChangeText={setCantManual}
                            placeholder="Ej. 24"
                            autoFocus
                        />

                        <Text style={stylesinventoryCount.label}>Código de barras (si venía vacío en QVET)</Text>
                        <TextInput
                            style={stylesinventoryCount.input}
                            value={cbManual}
                            onChangeText={setCbManual}
                            placeholder="Ej. 7501051138559"
                        />

                        <Text style={stylesinventoryCount.label}>Observaciones</Text>
                        <TextInput
                            style={stylesinventoryCount.input}
                            value={obsManual}
                            onChangeText={setObsManual}
                            placeholder="Opcional"
                        />

                        <View style={stylesinventoryCount.modalActions}>
                            <TouchableOpacity onPress={() => setItemEdit(null)} style={stylesinventoryCount.btnCancel}>
                                <Text style={stylesinventoryCount.btnCancelText}>Cancelar</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={guardarEdicionManual} style={stylesinventoryCount.btnSave}>
                                <Text style={stylesinventoryCount.btnSaveText}>Guardar</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
            <Toast />
        </View>
    );
};