import React, { useRef, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { MapaZonasLeafletProps } from 'src/types/zoneCalculator';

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

  // Actualizar pines, polígonos o centrar cámara cuando cambien las props
  useEffect(() => {
    const payload = JSON.stringify({
      type: 'UPDATE',
      origen,
      sucursalNombre,
      destino,
      destinoTitulo: destinoTitulo || 'Destino',
      poligonoSeleccionado,
    });
    webViewRef.current?.postMessage(payload);
  }, [origen, sucursalNombre, destino, destinoTitulo, poligonoSeleccionado]);

  // Centrar en GPS cuando el usuario presione el botón GPS
  useEffect(() => {
    if (gpsCoords) {
      webViewRef.current?.postMessage(
        JSON.stringify({ type: 'CENTER', coords: gpsCoords, zoom: 15 })
      );
    }
  }, [gpsCoords]);

  const manejarMensaje = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'MAP_CLICK' && data.coords) {
        onMapPress(data.coords);
      }
    } catch (e) {
      // Ignorar mensajes no JSON
    }
  };

  const htmlMapa = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
      <link rel="stylesheet" href="https://unpkg.com" />
      <script src="https://unpkg.com"></script>
      <style>
        html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; }
      </style>
    </head>
    <body>
      <div id="map"></div>
      <script>
        const origenInit = ${JSON.stringify(origen)};
        const poligonosData = ${JSON.stringify(poligonos || null)};
        const sucursalInit = ${JSON.stringify(sucursalNombre)};

        const map = L.map('map', { zoomControl: true }).setView([origenInit.latitude, origenInit.longitude], 13);

        // Mapa gratuito de OpenStreetMap (sin API Key)
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '© OpenStreetMap'
        }).addTo(map);

        // Dibujar todas las colonias
        if (poligonosData) {
          L.geoJSON(poligonosData, {
            style: { color: '#05aaca', weight: 1, opacity: 0.4, fillOpacity: 0.05 }
          }).addTo(map);
        }

        // Anillos de 1km a 5km alrededor de la clínica
        const radios =;
        radios.forEach(r => {
          L.circle([origenInit.latitude, origenInit.longitude], {
            radius: r,
            color: '#006064',
            weight: 1,
            opacity: 0.3,
            fill: false
          }).addTo(map);
        });

        // Marcador de la Clínica
        const markerClinica = L.marker([origenInit.latitude, origenInit.longitude])
          .addTo(map)
          .bindPopup('<b>' + sucursalInit + '</b><br>Origen');

        let markerDestino = null;
        let layerSeleccionada = null;

        // Detectar toque del usuario en el mapa
        map.on('click', function(e) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'MAP_CLICK',
            coords: { latitude: e.latlng.lat, longitude: e.latlng.lng }
          }));
        });

        // Escuchar actualizaciones desde React Native
        function procesarMensaje(event) {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === 'CENTER' && msg.coords) {
              map.setView([msg.coords.latitude, msg.coords.longitude], msg.zoom || 14);
            }
            if (msg.type === 'UPDATE') {
              if (layerSeleccionada) {
                map.removeLayer(layerSeleccionada);
                layerSeleccionada = null;
              }
              if (msg.poligonoSeleccionado) {
                layerSeleccionada = L.geoJSON(msg.poligonoSeleccionado, {
                  style: { color: '#27ae60', weight: 2, fillColor: '#27ae60', fillOpacity: 0.25 }
                }).addTo(map);
              }
              if (markerDestino) {
                map.removeLayer(markerDestino);
                markerDestino = null;
              }
              if (msg.destino) {
                markerDestino = L.circleMarker([msg.destino.latitude, msg.destino.longitude], {
                  radius: 8,
                  color: '#1e8449',
                  fillColor: '#27ae60',
                  fillOpacity: 1
                }).addTo(map).bindPopup(msg.destinoTitulo).openPopup();

                map.setView([msg.destino.latitude, msg.destino.longitude], 14);
              }
            }
          } catch (err) {}
        }

        document.addEventListener('message', procesarMensaje);
        window.addEventListener('message', procesarMensaje);
      </script>
    </body>
    </html>
  `;

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: htmlMapa }}
        onMessage={manejarMensaje}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        nestedScrollEnabled={true}
        style={styles.webview}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  webview: { flex: 1, backgroundColor: 'transparent' },
});