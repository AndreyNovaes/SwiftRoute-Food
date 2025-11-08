'use client';

/**
 * LiveMap Component - Displays real-time location of client and driver
 * Uses Leaflet for mapping (no API key required)
 */

import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { GeoCoordinates } from '@/lib/types';

// Fix for default marker icons in Leaflet with Next.js
const icon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const clientIcon = L.divIcon({
  className: 'custom-icon',
  html: `<div style="background-color: #3b82f6; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">
    <span style="font-size: 16px;">📍</span>
  </div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

const driverIcon = L.divIcon({
  className: 'custom-icon',
  html: `<div style="background-color: #10b981; width: 35px; height: 35px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">
    <span style="font-size: 18px;">🏍️</span>
  </div>`,
  iconSize: [35, 35],
  iconAnchor: [17.5, 17.5],
});

interface LiveMapProps {
  clientLocation: GeoCoordinates;
  driverLocation?: GeoCoordinates;
  pickupLocation?: GeoCoordinates;
  deliveryLocation?: GeoCoordinates;
  height?: string;
  zoom?: number;
  showRoute?: boolean;
}

/**
 * Componente interno para atualizar o centro do mapa
 */
function MapUpdater({
  clientLocation,
  driverLocation,
}: {
  clientLocation: GeoCoordinates;
  driverLocation?: GeoCoordinates;
}) {
  const map = useMap();

  useEffect(() => {
    if (clientLocation && driverLocation) {
      // Fit bounds to show both markers
      const bounds = L.latLngBounds(
        [clientLocation.latitude, clientLocation.longitude],
        [driverLocation.latitude, driverLocation.longitude]
      );
      map.fitBounds(bounds, { padding: [50, 50] });
    } else {
      map.setView([clientLocation.latitude, clientLocation.longitude], 13);
    }
  }, [
    map,
    clientLocation.latitude,
    clientLocation.longitude,
    driverLocation?.latitude,
    driverLocation?.longitude,
  ]);

  return null;
}

export default function LiveMap({
  clientLocation,
  driverLocation,
  pickupLocation,
  deliveryLocation,
  height = '500px',
  zoom = 13,
  showRoute = false,
}: LiveMapProps) {
  const mapRef = useRef<L.Map | null>(null);

  return (
    <div
      className="rounded-lg overflow-hidden border-2 border-gray-200 shadow-lg"
      style={{ height }}
      data-testid="live-map"
    >
      <MapContainer
        center={[clientLocation.latitude, clientLocation.longitude]}
        zoom={zoom}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%' }}
        ref={mapRef}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapUpdater
          clientLocation={clientLocation}
          driverLocation={driverLocation}
        />

        {/* Client Marker */}
        <Marker
          position={[clientLocation.latitude, clientLocation.longitude]}
          icon={clientIcon}
        >
          <Popup>
            <div className="text-center">
              <strong>📍 Cliente</strong>
              <br />
              <span className="text-xs">
                {clientLocation.latitude.toFixed(4)},{' '}
                {clientLocation.longitude.toFixed(4)}
              </span>
            </div>
          </Popup>
        </Marker>

        {/* Driver Marker */}
        {driverLocation && (
          <Marker
            position={[driverLocation.latitude, driverLocation.longitude]}
            icon={driverIcon}
          >
            <Popup>
              <div className="text-center">
                <strong>🏍️ Entregador</strong>
                <br />
                <span className="text-xs">
                  {driverLocation.latitude.toFixed(4)},{' '}
                  {driverLocation.longitude.toFixed(4)}
                </span>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Pickup Location (if different from client) */}
        {pickupLocation && (
          <Marker
            position={[pickupLocation.latitude, pickupLocation.longitude]}
            icon={icon}
          >
            <Popup>
              <div className="text-center">
                <strong>🏪 Coleta</strong>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Delivery Location (if different from client) */}
        {deliveryLocation && (
          <Marker
            position={[deliveryLocation.latitude, deliveryLocation.longitude]}
            icon={icon}
          >
            <Popup>
              <div className="text-center">
                <strong>🎯 Entrega</strong>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}
