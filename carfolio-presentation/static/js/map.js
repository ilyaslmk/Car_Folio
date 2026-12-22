// ==========================================================================
// DONNÉES RÉGIONALES DÉTAILLÉES : TÉTOUAN · M'DIQ · FNIDEQ
// ==========================================================================
const ZONES_DATABASE = {
  tetouan: {
    id: "tetouan",
    nom: "Tétouan",
    titre: "Hub Métropolitain & Centre d'Audit Principal",
    badge: "Zone Pilote Majeure",
    desc: "Centre névralgique de nos opérations dans le Nord. Tétouan accueille nos 3 centres d'inspection principaux équipés pour les diagnostics électroniques, géométrie des trains et bancs d'essai moteur.",
    coords: [35.5785, -5.3684],
    zoom: 12,
    garages_count: 4,
    controles_realises: 128,
    garages: [
      { nom: "Garage Atlas Performance", quartier: "Zone Industrielle Route de Martil", tel: "+212 5 39 96 12 34", spec: "Diagnostic OBD & Châssis" },
      { nom: "Centre Auto Tétouan Nord", quartier: "Avenue des FAR", tel: "+212 5 39 70 88 90", spec: "Mécanique générale & Moteur" },
      { nom: "Atelier Al Andalous", quartier: "Wilaya", tel: "+212 5 39 99 44 21", spec: "Carrosserie & Peinture au micromètre" }
    ]
  },
  mdiq: {
    id: "mdiq",
    nom: "M'diq (Rincón)",
    titre: "Antenne Côtière & Prise en Charge Rapide",
    badge: "Bassin Littoral Smir / Cabo",
    desc: "Idéalement situé sur la rocade côtière A7, notre atelier partenaire de M'diq dessert les particuliers et résidents de la côte (Marina, Cabo Negro, Restinga) pour des audits rapides sur rendez-vous.",
    coords: [35.6858, -5.3253],
    zoom: 13,
    garages_count: 2,
    controles_realises: 46,
    garages: [
      { nom: "Garage Marina Auto", quartier: "Boulevard Hassan II, M'diq", tel: "+212 5 39 97 50 11", spec: "Contrôle multipoints & Compteur" },
      { nom: "Auto Rincón Services", quartier: "Route de Cabo Negro", tel: "+212 5 39 66 33 22", spec: "Freinage & Sécurité active" }
    ]
  },
  fnideq: {
    id: "fnideq",
    nom: "Fnideq (Castillejos)",
    titre: "Pôle Frontalier & Contrôle de Conformité",
    badge: "Axe Stratégique Bab Sebta",
    desc: "Station stratégique assurant l'audit des véhicules de la zone frontalière, vérification approfondie des papiers, carte grise, détection de modifications structurelles et contrôle des soubassements.",
    coords: [35.8452, -5.3558],
    zoom: 13,
    garages_count: 2,
    controles_realises: 39,
    garages: [
      { nom: "Garage Bab Sebta Certif", quartier: "Avenue Mohammed V, Fnideq", tel: "+212 5 39 98 10 05", spec: "Vérification VIN & Non-gage" },
      { nom: "Détroit Auto Contrôle", quartier: "Entrée Sud Fnideq", tel: "+212 5 39 98 44 12", spec: "Moteur & Boîte de vitesses" }
    ]
  }
};

let mapInstance = null;
let markersMap = {};

function initRealisticLeafletMap() {
  const mapElement = document.getElementById('leafletMap');
  if (!mapElement || typeof L === 'undefined') return;

  mapInstance = L.map('leafletMap', {
    center: [35.71, -5.34],
    zoom: 11,
    minZoom: 10,
    maxZoom: 16,
    scrollWheelZoom: false,
    zoomControl: false,
    attributionControl: false,
    zoomAnimation: true,
    fadeAnimation: true,
    markerZoomAnimation: true,
    inertia: true,
    inertiaDeceleration: 2400,
    zoomSnap: 0.25,
    zoomDelta: 0.5
  });

  L.control.zoom({ position: 'bottomright' }).addTo(mapInstance);
  L.control.attribution({ position: 'bottomleft', prefix: false })
    .addAttribution('&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>')
    .addTo(mapInstance);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '',
    maxZoom: 19
  }).addTo(mapInstance);

  setTimeout(() => mapInstance.invalidateSize(), 250);
  window.addEventListener('load', () => mapInstance.invalidateSize());

  function createCarFolioMarker(cityKey, coords) {
    const iconHtml = `
      <div class="custom-carfolio-pin" id="marker-${cityKey}">
        <div class="pin-radar-pulse"></div>
        <div class="pin-core">
          <span class="ms">directions_car</span>
        </div>
      </div>
    `;

    const customIcon = L.divIcon({
      html: iconHtml,
      className: 'leaflet-carfolio-div-icon',
      iconSize: [42, 42],
      iconAnchor: [21, 21],
      popupAnchor: [0, -22]
    });

    const marker = L.marker(coords, { icon: customIcon }).addTo(mapInstance);
    const data = ZONES_DATABASE[cityKey];

    const popupContent = `
      <div style="font-family:'Manrope',sans-serif; min-width:195px;">
        <span style="background:#eef8fd; color:#01405b; font-weight:800; font-size:11px; padding:2px 8px; border-radius:999px; border:1px solid #bae6fd;">${data.badge}</span>
        <h4 style="margin:6px 0 2px; color:#0b1220; font-size:15px; font-weight:800;">${data.nom}</h4>
        <div style="font-size:12px; color:#64748b; margin-bottom:8px;">${data.garages_count} garages agréés · ${data.controles_realises} contrôles</div>
        <button onclick="selectZone('${cityKey}')" style="background:#0b1220; color:#ffffff; border:none; padding:6px 12px; border-radius:999px; font-weight:700; font-size:11px; width:100%; cursor:pointer;">
          Afficher les ateliers →
        </button>
      </div>
    `;

    marker.bindPopup(popupContent);
    marker.on('click', () => selectZone(cityKey));
    markersMap[cityKey] = marker;
  }

  createCarFolioMarker('tetouan', ZONES_DATABASE.tetouan.coords);
  createCarFolioMarker('mdiq', ZONES_DATABASE.mdiq.coords);
  createCarFolioMarker('fnideq', ZONES_DATABASE.fnideq.coords);

  const routePoints = [
    [35.8452, -5.3558],
    [35.7900, -5.3450],
    [35.6858, -5.3253],
    [35.6200, -5.2850],
    [35.5785, -5.3684]
  ];

  L.polyline(routePoints, {
    color: '#00c2ff',
    weight: 3.5,
    opacity: 0.9,
    dashArray: '6, 8',
    lineJoin: 'round'
  }).addTo(mapInstance);
}

window.selectZone = function (cityKey) {
  const data = ZONES_DATABASE[cityKey];
  if (!data) return;

  document.querySelectorAll('.btn-city-pill').forEach((btn) => {
    const active = btn.dataset.city === cityKey;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  if (mapInstance) {
    mapInstance.stop();
    mapInstance.flyTo(data.coords, data.zoom, {
      animate: true,
      duration: 0.85,
      easeLinearity: 0.2
    });
    if (markersMap[cityKey]) {
      mapInstance.once('moveend', () => {
        if (markersMap[cityKey]) markersMap[cityKey].openPopup();
      });
    }
  }

  const panel = document.getElementById('zoneDetailsPanel');
  if (!panel) return;

  const garagesHtml = data.garages
    .map(
      (g) => `
      <div class="zone-garage-item">
        <div>
          <h5>${g.nom}</h5>
          <div class="loc-spec">${g.quartier} · <b style="color:#00c2ff;">${g.spec}</b></div>
        </div>
        <a href="tel:${g.tel.replace(/\s+/g, '')}" class="phone-badge">${g.tel}</a>
      </div>`
    )
    .join('');

  panel.innerHTML = `
    <span class="zone-tag-badge">${data.badge}</span>
    <h3>${data.nom}</h3>
    <div class="zone-subtitle">${data.titre}</div>
    <p class="zone-desc">${data.desc}</p>

    <div class="zone-kpis-grid">
      <div class="zone-kpi-box">
        <b>${data.garages_count}</b>
        <span>Ateliers Agréés CarFolio</span>
      </div>
      <div class="zone-kpi-box">
        <b>${data.controles_realises}</b>
        <span>Véhicules Certifiés</span>
      </div>
    </div>

    <div class="zone-garages-title">Garages Partenaires Officiels à ${data.nom}</div>
    <div class="zone-garages-list">${garagesHtml}</div>
  `;
};

document.addEventListener('DOMContentLoaded', () => {
  initRealisticLeafletMap();

  document.querySelectorAll('.btn-city-pill').forEach((btn) => {
    btn.addEventListener('click', () => selectZone(btn.dataset.city));
  });

  selectZone('tetouan');
});
