import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Charger, Coordinates } from '../types/charger';
import { getGoogleMapsDirectionsUrl } from '../api/client';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function createChargerIcon(isFast: boolean, isSelected: boolean) {
  const classes = ['charger-marker'];
  if (isFast) classes.push('charger-marker--fast');
  if (isSelected) classes.push('charger-marker--selected');

  return L.divIcon({
    className: '',
    html: `<div class="${classes.join(' ')}"></div>`,
    iconSize: isSelected ? [20, 20] : [14, 14],
    iconAnchor: isSelected ? [10, 10] : [7, 7],
  });
}

const userIcon = L.divIcon({
  className: '',
  html: `<div style="background:#0d9488;border:3px solid white;border-radius:50%;width:18px;height:18px;box-shadow:0 2px 8px rgba(0,0,0,0.35)"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function MapController({
  center,
  selectedCharger,
}: {
  center: Coordinates;
  selectedCharger: Charger | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (selectedCharger) {
      map.flyTo([selectedCharger.latitude, selectedCharger.longitude], 15, { duration: 0.6 });
    } else {
      map.flyTo([center.lat, center.lng], 13, { duration: 0.6 });
    }
  }, [map, center, selectedCharger]);

  return null;
}

function MapResizeFix() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(container);
    const t1 = setTimeout(() => map.invalidateSize(), 100);
    const t2 = setTimeout(() => map.invalidateSize(), 500);
    return () => {
      ro.disconnect();
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [map]);

  return null;
}

interface ChargerMapProps {
  center: Coordinates;
  chargers: Charger[];
  selectedCharger: Charger | null;
  onSelectCharger: (charger: Charger) => void;
}

export default function ChargerMap({
  center,
  chargers,
  selectedCharger,
  onSelectCharger,
}: ChargerMapProps) {
  const icons = useMemo(() => {
    const cache = new Map<string, L.DivIcon>();
    return (charger: Charger) => {
      const key = `${charger.id}-${charger.isFastCharge}-${selectedCharger?.id === charger.id}`;
      if (!cache.has(key)) {
        cache.set(key, createChargerIcon(charger.isFastCharge, selectedCharger?.id === charger.id));
      }
      return cache.get(key)!;
    };
  }, [selectedCharger]);

  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={13}
      className="charger-map"
      zoomControl={true}
      scrollWheelZoom={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      <MapController center={center} selectedCharger={selectedCharger} />
      <MapResizeFix />
      <Marker position={[center.lat, center.lng]} icon={userIcon}>
        <Popup>You are here</Popup>
      </Marker>
      {chargers.map((charger) => (
        <Marker
          key={charger.id}
          position={[charger.latitude, charger.longitude]}
          icon={icons(charger)}
          eventHandlers={{ click: () => onSelectCharger(charger) }}
        >
          <Popup>
            <div className="map-popup">
              <p className="font-semibold text-sm">{charger.name}</p>
              <p className="text-xs text-gray-500 mt-0.5">{charger.operator}</p>
              {charger.powerKw && <p className="text-xs mt-1">{charger.powerKw} kW</p>}
              {charger.distanceKm !== null && (
                <p className="text-xs text-gray-500">{charger.distanceKm.toFixed(1)} km away</p>
              )}
              <a
                href={getGoogleMapsDirectionsUrl(charger.latitude, charger.longitude, center.lat, center.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-2 text-xs text-teal-600 font-medium hover:underline"
              >
                Navigate →
              </a>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
