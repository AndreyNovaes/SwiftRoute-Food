'use client';

/**
 * GeoMockPanel - Painel de Controle para Testes de Geolocalização
 * CRITICAL FOR QA: Permite controle manual de coordenadas e simulação de movimento
 */

import { useState, useEffect, useRef } from 'react';
import { useOrderStore } from '@/store/orderStore';
import { GeoCoordinates } from '@/lib/types';
import { simulateMovement } from '@/lib/pricing';

interface GeoMockPanelProps {
  onLocationUpdate?: (client: GeoCoordinates, driver: GeoCoordinates) => void;
}

export default function GeoMockPanel({ onLocationUpdate }: GeoMockPanelProps) {
  const {
    testMode,
    setTestMode,
    geoMock,
    setClientLocation,
    setDriverLocation,
    startDriverMovement,
    stopDriverMovement,
    currentOrder,
  } = useOrderStore();

  const [clientLat, setClientLat] = useState(
    geoMock.clientLocation.latitude.toString()
  );
  const [clientLng, setClientLng] = useState(
    geoMock.clientLocation.longitude.toString()
  );
  const [driverLat, setDriverLat] = useState(
    geoMock.driverLocation.latitude.toString()
  );
  const [driverLng, setDriverLng] = useState(
    geoMock.driverLocation.longitude.toString()
  );

  const movementIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Sincroniza campos com o store
  useEffect(() => {
    setClientLat(geoMock.clientLocation.latitude.toString());
    setClientLng(geoMock.clientLocation.longitude.toString());
  }, [geoMock.clientLocation]);

  useEffect(() => {
    setDriverLat(geoMock.driverLocation.latitude.toString());
    setDriverLng(geoMock.driverLocation.longitude.toString());
  }, [geoMock.driverLocation]);

  // Simula movimento do entregador
  useEffect(() => {
    if (geoMock.isMoving && currentOrder) {
      movementIntervalRef.current = setInterval(() => {
        const destination = currentOrder.deliveryLocation;
        const currentDriverLocation = geoMock.driverLocation;

        const newLocation = simulateMovement(
          currentDriverLocation,
          destination,
          geoMock.movementIntervalMs / 1000, // Converte para segundos
          30 // 30 km/h
        );

        setDriverLocation(newLocation);

        if (onLocationUpdate) {
          onLocationUpdate(geoMock.clientLocation, newLocation);
        }
      }, geoMock.movementIntervalMs);
    } else {
      if (movementIntervalRef.current) {
        clearInterval(movementIntervalRef.current);
        movementIntervalRef.current = null;
      }
    }

    return () => {
      if (movementIntervalRef.current) {
        clearInterval(movementIntervalRef.current);
      }
    };
  }, [
    geoMock.isMoving,
    geoMock.driverLocation,
    geoMock.clientLocation,
    geoMock.movementIntervalMs,
    currentOrder,
    setDriverLocation,
    onLocationUpdate,
  ]);

  const handleUpdateClientLocation = () => {
    const lat = parseFloat(clientLat);
    const lng = parseFloat(clientLng);

    if (isNaN(lat) || isNaN(lng)) {
      alert('Coordenadas inválidas');
      return;
    }

    const newLocation: GeoCoordinates = { latitude: lat, longitude: lng };
    setClientLocation(newLocation);

    if (onLocationUpdate) {
      onLocationUpdate(newLocation, geoMock.driverLocation);
    }
  };

  const handleUpdateDriverLocation = () => {
    const lat = parseFloat(driverLat);
    const lng = parseFloat(driverLng);

    if (isNaN(lat) || isNaN(lng)) {
      alert('Coordenadas inválidas');
      return;
    }

    const newLocation: GeoCoordinates = { latitude: lat, longitude: lng };
    setDriverLocation(newLocation);

    if (onLocationUpdate) {
      onLocationUpdate(geoMock.clientLocation, newLocation);
    }
  };

  const handleToggleMovement = () => {
    if (geoMock.isMoving) {
      stopDriverMovement();
    } else {
      if (!currentOrder) {
        alert('Nenhum pedido ativo para simular movimento');
        return;
      }
      startDriverMovement();
    }
  };

  // Presets de localização para testes rápidos
  const applyPreset = (preset: 'sao-paulo' | 'rio' | 'bh') => {
    const presets = {
      'sao-paulo': {
        client: { latitude: -23.5505, longitude: -46.6333 },
        driver: { latitude: -23.5489, longitude: -46.6388 },
      },
      rio: {
        client: { latitude: -22.9068, longitude: -43.1729 },
        driver: { latitude: -22.9035, longitude: -43.2096 },
      },
      bh: {
        client: { latitude: -19.9167, longitude: -43.9345 },
        driver: { latitude: -19.9245, longitude: -43.9502 },
      },
    };

    const selected = presets[preset];
    setClientLocation(selected.client);
    setDriverLocation(selected.driver);

    if (onLocationUpdate) {
      onLocationUpdate(selected.client, selected.driver);
    }
  };

  if (!testMode.enabled) {
    return null;
  }

  return (
    <div
      data-testid="geo-mock-panel"
      className="fixed bottom-4 right-4 z-50 w-96 bg-gray-900 text-white rounded-lg shadow-2xl border border-yellow-500"
    >
      <div className="bg-yellow-500 text-black px-4 py-2 font-bold rounded-t-lg flex items-center justify-between">
        <span>🧪 TEST MODE - Geo Control</span>
        <button
          onClick={() => setTestMode({ enabled: false })}
          className="hover:bg-yellow-600 px-2 rounded"
        >
          ✕
        </button>
      </div>

      <div className="p-4 space-y-4 max-h-[600px] overflow-y-auto">
        {/* Presets */}
        <div>
          <label className="block text-xs font-bold mb-2">Quick Presets:</label>
          <div className="flex gap-2">
            <button
              onClick={() => applyPreset('sao-paulo')}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-xs"
            >
              São Paulo
            </button>
            <button
              onClick={() => applyPreset('rio')}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-xs"
            >
              Rio
            </button>
            <button
              onClick={() => applyPreset('bh')}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-xs"
            >
              BH
            </button>
          </div>
        </div>

        {/* Client Location */}
        <div className="border border-gray-700 rounded p-3">
          <label className="block text-sm font-bold mb-2">
            📍 Cliente Location
          </label>
          <div className="space-y-2">
            <input
              type="text"
              placeholder="Latitude"
              value={clientLat}
              onChange={(e) => setClientLat(e.target.value)}
              className="w-full px-2 py-1 bg-gray-800 border border-gray-600 rounded text-sm"
              data-testid="client-latitude-input"
            />
            <input
              type="text"
              placeholder="Longitude"
              value={clientLng}
              onChange={(e) => setClientLng(e.target.value)}
              className="w-full px-2 py-1 bg-gray-800 border border-gray-600 rounded text-sm"
              data-testid="client-longitude-input"
            />
            <button
              onClick={handleUpdateClientLocation}
              className="w-full px-3 py-1 bg-green-600 hover:bg-green-700 rounded text-sm"
              data-testid="update-client-location-button"
            >
              Update Client Location
            </button>
          </div>
        </div>

        {/* Driver Location */}
        <div className="border border-gray-700 rounded p-3">
          <label className="block text-sm font-bold mb-2">
            🏍️ Entregador Location
          </label>
          <div className="space-y-2">
            <input
              type="text"
              placeholder="Latitude"
              value={driverLat}
              onChange={(e) => setDriverLat(e.target.value)}
              className="w-full px-2 py-1 bg-gray-800 border border-gray-600 rounded text-sm"
              data-testid="driver-latitude-input"
            />
            <input
              type="text"
              placeholder="Longitude"
              value={driverLng}
              onChange={(e) => setDriverLng(e.target.value)}
              className="w-full px-2 py-1 bg-gray-800 border border-gray-600 rounded text-sm"
              data-testid="driver-longitude-input"
            />
            <button
              onClick={handleUpdateDriverLocation}
              className="w-full px-3 py-1 bg-green-600 hover:bg-green-700 rounded text-sm"
              data-testid="update-driver-location-button"
            >
              Update Driver Location
            </button>
          </div>
        </div>

        {/* Movement Simulation */}
        <div className="border border-gray-700 rounded p-3">
          <label className="block text-sm font-bold mb-2">
            🚀 Movement Simulation
          </label>
          <button
            onClick={handleToggleMovement}
            className={`w-full px-3 py-2 rounded font-bold ${
              geoMock.isMoving
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
            data-testid="toggle-driver-movement-button"
            disabled={!currentOrder}
          >
            {geoMock.isMoving ? '⏸️ Stop Movement' : '▶️ Simulate Movement'}
          </button>
          {!currentOrder && (
            <p className="text-xs text-yellow-400 mt-2">
              ⚠️ Create an order first to simulate movement
            </p>
          )}
        </div>

        {/* Factors */}
        <div className="border border-gray-700 rounded p-3">
          <label className="block text-sm font-bold mb-2">⚙️ Factors</label>
          <div className="space-y-2">
            <div>
              <label className="text-xs">Demand Factor: {testMode.demandFactor}x</label>
              <input
                type="range"
                min="0.5"
                max="5"
                step="0.1"
                value={testMode.demandFactor}
                onChange={(e) =>
                  setTestMode({ demandFactor: parseFloat(e.target.value) })
                }
                className="w-full"
                data-testid="demand-factor-slider"
              />
            </div>
            <div>
              <label className="text-xs">Traffic Factor: {testMode.trafficFactor}x</label>
              <input
                type="range"
                min="0.5"
                max="3"
                step="0.1"
                value={testMode.trafficFactor}
                onChange={(e) =>
                  setTestMode({ trafficFactor: parseFloat(e.target.value) })
                }
                className="w-full"
                data-testid="traffic-factor-slider"
              />
            </div>
          </div>
        </div>

        {/* Current Status */}
        <div className="border border-gray-700 rounded p-3 text-xs">
          <label className="block font-bold mb-1">📊 Current Status:</label>
          <div className="space-y-1 text-gray-300">
            <div>Client: {geoMock.clientLocation.latitude.toFixed(4)}, {geoMock.clientLocation.longitude.toFixed(4)}</div>
            <div>Driver: {geoMock.driverLocation.latitude.toFixed(4)}, {geoMock.driverLocation.longitude.toFixed(4)}</div>
            <div>Moving: {geoMock.isMoving ? '✅ Yes' : '❌ No'}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
