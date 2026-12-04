import React, { useRef, useEffect } from 'react';
import { View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { styles } from 'src/styles/zoneCalculator';
import { MapaZonasLeafletProps } from 'src/types/zoneCalculator';
import { LEAFLET_CSS, LEAFLET_JS } from 'src/utils/leafletBundle';

const GEOAPIFY_API_KEY = 'df89621d485440e5bacf78814c4d542e';

export const MapaZonasLeaflet: React.FC<MapaZonasLeafletProps> = ({
  origen,
  sucursalNombre,
  destino,
  destinoTitulo,
  poligonos,
  poligonoSeleccionado,
  onMapPress,
  gpsCoords,
}) => {
  const webViewRef = useRef<WebView | null>(null);

  const htmlMapa =
    '<!DOCTYPE html><html><head>' +
    '<meta charset="utf-8" />' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />' +
    '<style>' + LEAFLET_CSS + '</style>' +
    '<style>' +
    '*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}' +
    'html,body,#map{width:100%;height:100%;background:#f2efe9;}' +
    '.leaflet-control-attribution{display:none!important;}' +
    '.leaflet-interactive, path:focus, svg:focus { outline: none !important; }' +
    '</style></head><body>' +
    '<div id="map"></div>' +
    '<script>' + LEAFLET_JS + '<\/script>' +
    '<script>' +
    'window.map = null; window.baseLayer = null; window.markerDestino = null; window.layerSeleccionada = null;' +
    'window.initBaalakMap = function(origen, sucursalNombre, poligonos) {' +
    '  if (!window.L) return;' +
    '  if (!window.map) {' +
    '    window.map = L.map("map", { zoomControl: true, attributionControl: false }).setView([origen.latitude, origen.longitude], 14);' +
    '    var dominioGeo = ["maps", "geoapify", "com"].join(".");' +
    '    var rutaGeo = ["", "v1", "tile", "osm-bright", "{z}", "{x}", "{y}.png?apiKey="].join("/");' +
    '    L.tileLayer("https://" + dominioGeo + rutaGeo + "' + GEOAPIFY_API_KEY + '", { maxZoom: 20 }).addTo(window.map);' +
    '    setTimeout(function() { if (window.map) window.map.invalidateSize(true); }, 350);' +
    '    window.map.on("click", function(e) {' +
    '      if (window.ReactNativeWebView) {' +
    '        window.ReactNativeWebView.postMessage(JSON.stringify({ type: "MAP_CLICK", coords: { latitude: e.latlng.lat, longitude: e.latlng.lng } }));' +
    '      }' +
    '    });' +
    '  } else { window.map.setView([origen.latitude, origen.longitude], 14); }' +
    '  if (window.baseLayer) window.map.removeLayer(window.baseLayer);' +
    '  window.baseLayer = L.layerGroup().addTo(window.map);' +
    '  if (poligonos && poligonos.features) {' +
    '    L.geoJSON(poligonos, {' +
    '      interactive: false,' +
    '      style: { color: "#05aaca", weight: 1.5, opacity: 0.7, fillColor: "#05aaca", fillOpacity: 0.06 }' +
    '    }).addTo(window.baseLayer);' +
    '  }' +
    '  var radios = new Array(1000, 2000, 3000, 4000, 5000);' +
    '  for (var i = 0; i < radios.length; i++) {' +
    '    L.circle([origen.latitude, origen.longitude], { interactive: false, radius: radios[i], color: "#006064", weight: 1, opacity: 0.35, fill: false }).addTo(window.baseLayer);' +
    '  }' +
    '  L.circleMarker([origen.latitude, origen.longitude], { radius: 9, color: "#004d40", fillColor: "#006064", fillOpacity: 1 })' +
    '    .addTo(window.baseLayer).bindPopup("<b>" + (sucursalNombre || "Clínica") + "</b><br>Origen");' +
    '};' +
    'window.updateBaalakSelection = function(destino, destinoTitulo, poligonoSeleccionado) {' +
    '  if (!window.map || !window.L) return;' +
    '  if (window.layerSeleccionada) { window.map.removeLayer(window.layerSeleccionada); window.layerSeleccionada = null; }' +
    '  if (poligonoSeleccionado) {' +
    '    window.layerSeleccionada = L.geoJSON(poligonoSeleccionado, { interactive: false, style: { color: "#27ae60", weight: 2.5, fillColor: "#27ae60", fillOpacity: 0.25 } }).addTo(window.map);' +
    '  }' +
    '  if (window.markerDestino) { window.map.removeLayer(window.markerDestino); window.markerDestino = null; }' +
    '  if (destino) {' +
    '    window.markerDestino = L.circleMarker([destino.latitude, destino.longitude], { radius: 8, color: "#1e8449", fillColor: "#27ae60", fillOpacity: 1 }).addTo(window.map).bindPopup(destinoTitulo || "Destino").openPopup();' +
    '    window.map.setView([destino.latitude, destino.longitude], 15);' +
    '  }' +
    '};' +
    'window.centerBaalakMap = function(coords, zoom) {' +
    '  if (window.map && coords) window.map.setView([coords.latitude, coords.longitude], zoom || 15);' +
    '};' +
    'window.initBaalakMap(' + JSON.stringify(origen) + ',' + JSON.stringify(sucursalNombre) + ',' + JSON.stringify(poligonos || null) + ');' +
    '<\/script></body></html>';

  useEffect(() => {
    const js = `if(window.updateBaalakSelection){window.updateBaalakSelection(${JSON.stringify(destino)},${JSON.stringify(destinoTitulo || 'Destino')},${JSON.stringify(poligonoSeleccionado || null)});}true;`;
    webViewRef.current?.injectJavaScript(js);
  }, [destino, destinoTitulo, poligonoSeleccionado]);

  useEffect(() => {
    if (!gpsCoords) return;
    const js = `if(window.centerBaalakMap){window.centerBaalakMap(${JSON.stringify(gpsCoords)},15);}true;`;
    webViewRef.current?.injectJavaScript(js);
  }, [gpsCoords]);

  const manejarMensaje = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'MAP_CLICK' && data.coords) {
        onMapPress(data.coords);
      }
    } catch (e) {}
  };

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: htmlMapa }}
        onMessage={manejarMensaje}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        mixedContentMode="always"
        style={styles.webview}
      />
    </View>
  );
};