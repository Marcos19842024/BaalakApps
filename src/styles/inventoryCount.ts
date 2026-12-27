import { StyleSheet } from "react-native";

export const stylesinventoryCount = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8fafc',
        padding: 12
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10
    },
    chipSesion: {
        backgroundColor: '#e2e8f0',
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 16,
        marginRight: 8
    },
    chipSesionActiva: {
        backgroundColor: '#05aaca'
    },
    chipTexto: {
        color: '#334155',
        fontSize: 12,
        fontWeight: '600'
    },
    chipTextoActivo: {
        color: '#fff'
    },
    emptyText: {
        color: '#64748b',
        fontSize: 13,
        paddingVertical: 6
    },
    btnRefresh: {
        padding: 8,
        backgroundColor: '#fff',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        marginLeft: 6
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 8
    },
    btnScan: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 11,
        borderRadius: 8
    },
    btnScanText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14
    },
    badgeAvance: {
        backgroundColor: '#e0f2fe',
        paddingHorizontal: 12,
        paddingVertical: 11,
        borderRadius: 8
    },
    badgeAvanceText: {
        color: '#0369a1',
        fontWeight: 'bold',
        fontSize: 13
    },
    cameraBox: {
        height: 190,
        borderRadius: 10,
        overflow: 'hidden',
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#cbd5e1'
    },
    feedbackBar: {
        backgroundColor: '#dcfce7',
        padding: 8,
        borderRadius: 6,
        marginBottom: 8
    },
    feedbackText: {
        color: '#15803d',
        fontWeight: 'bold',
        fontSize: 12
    },
    searchInput: {
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#cbd5e1',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginBottom: 8
    },
    cardItem: {
        backgroundColor: '#fff',
        padding: 11,
        borderRadius: 8,
        marginBottom: 7,
        flexDirection: 'row',
        borderWidth: 1,
        borderColor: '#e2e8f0'
    },
    cardItemContado: {
        backgroundColor: '#f0fdf4',
        borderColor: '#86efac'
    },
    itemTitle: {
        fontWeight: 'bold',
        fontSize: 13,
        color: '#0f172a'
    },
    itemSub: {
        fontSize: 11,
        color: '#64748b',
        marginTop: 2
    },
    itemCad: {
        fontSize: 11,
        color: '#d97706',
        marginTop: 2
    },
    itemFisico: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#05aaca'
    },
    itemQvet: {
        fontSize: 11,
        color: '#64748b'
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'center',
        padding: 20
    },
    modalCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 18
    },
    modalTitle: {
        fontWeight: 'bold',
        fontSize: 15,
        color: '#0f172a'
    },
    modalSub: {
        fontSize: 12,
        color: '#64748b',
        marginBottom: 12
    },
    label: {
        fontSize: 12,
        fontWeight: '600',
        color: '#334155',
        marginBottom: 4
    },
    input: {
        borderWidth: 1,
        borderColor: '#cbd5e1',
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 8,
        marginBottom: 12
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 10, marginTop: 4
    },
    btnCancel: {
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: 8,
        backgroundColor: '#f1f5f9'
    },
    btnCancelText: {
        color: '#475569',
        fontWeight: '600'
    },
    btnSave: {
        paddingHorizontal: 16,
        paddingVertical: 9,
        borderRadius: 8,
        backgroundColor: '#05aaca'
    },
    btnSaveText: {
        color: '#fff',
        fontWeight: 'bold'
    },
})