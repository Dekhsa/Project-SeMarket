/**
 * SeMarket — components/map-view.js
 * Leaflet map wrapper
 */

/**
 * Initialize a Leaflet map (Leaflet loaded via CDN)
 * @param {string} containerId - DOM element ID
 * @param {object} options
 * @returns {L.Map|null}
 */
export function createMap(containerId, options = {}) {
    const container = document.getElementById(containerId);
    if (!container || typeof L === 'undefined') {
        console.warn('Leaflet or container not found');
        return null;
    }

    const defaults = {
        center: [-2.5, 118.0], // Center of Indonesia
        zoom: 5,
        zoomControl: true,
        attributionControl: false,
    };

    const map = L.map(containerId, { ...defaults, ...options });

    // Dark tile layer
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        subdomains: 'abcd',
        maxZoom: 19,
    }).addTo(map);

    return map;
}

/**
 * Add markers to map
 * @param {L.Map} map
 * @param {Array<{lat:number, lng:number, label?:string, popup?:string}>} markers
 * @param {string} color - CSS color for marker
 * @returns {L.LayerGroup}
 */
export function addMarkers(map, markers, color = '#10B981') {
    if (!map) return null;

    const markerIcon = L.divIcon({
        className: 'custom-marker',
        html: `<div style="
      width: 12px; height: 12px;
      background: ${color};
      border-radius: 50%;
      border: 2px solid rgba(255,255,255,0.8);
      box-shadow: 0 0 10px ${color}80;
    "></div>`,
        iconSize: [12, 12],
        iconAnchor: [6, 6],
    });

    const layerGroup = L.layerGroup();

    markers.forEach(m => {
        const marker = L.marker([m.lat, m.lng], { icon: markerIcon });
        if (m.popup) {
            marker.bindPopup(`
        <div style="font-family: Inter, sans-serif; font-size: 13px; color: #333; min-width: 150px;">
          ${m.popup}
        </div>
      `);
        }
        layerGroup.addLayer(marker);
    });

    layerGroup.addTo(map);
    return layerGroup;
}

/**
 * Destroy map instance
 */
export function destroyMap(map) {
    if (map) {
        map.remove();
    }
}
