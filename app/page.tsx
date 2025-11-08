'use client';

/**
 * Client Main Page - Order Creation
 * Permite criar um pedido e visualizar estimativas
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useOrderStore } from '@/store/orderStore';
import {
  GeoCoordinates,
  Address,
  CreateOrderRequest,
  PriceEstimateRequest,
  PriceEstimateResponse,
  OrderItem,
} from '@/lib/types';
import { calculatePriceForRoute, calculateETAForRoute, formatPrice, formatETA } from '@/lib/pricing';
import dynamic from 'next/dynamic';
import GeoMockPanel from '@/components/test/GeoMockPanel';

// Importa LiveMap dinamicamente para evitar problemas com SSR
const LiveMap = dynamic(() => import('@/components/map/LiveMap'), {
  ssr: false,
  loading: () => <div className="h-96 bg-gray-200 animate-pulse rounded-lg" />,
});

export default function ClientHomePage() {
  const router = useRouter();
  const { testMode, geoMock, setIsLoading, isLoading } = useOrderStore();

  // Form state
  const [pickupAddress, setPickupAddress] = useState('Av. Paulista, 1000 - São Paulo, SP');
  const [deliveryAddress, setDeliveryAddress] = useState('Rua Augusta, 500 - São Paulo, SP');
  const [instructions, setInstructions] = useState('');

  // Estimativas
  const [priceEstimate, setPriceEstimate] = useState<number | null>(null);
  const [etaEstimate, setEtaEstimate] = useState<number | null>(null);

  // Locations (em produção, seria geocodificado dos endereços)
  const [pickupLocation] = useState<GeoCoordinates>(geoMock.clientLocation);
  const [deliveryLocation] = useState<GeoCoordinates>({
    latitude: geoMock.clientLocation.latitude + 0.01,
    longitude: geoMock.clientLocation.longitude + 0.01,
  });

  // Calcula estimativas quando muda o endereço ou fatores de teste
  useEffect(() => {
    const pricing = calculatePriceForRoute(
      pickupLocation,
      deliveryLocation,
      testMode.demandFactor
    );

    const eta = calculateETAForRoute(
      pickupLocation,
      deliveryLocation,
      testMode.trafficFactor
    );

    setPriceEstimate(pricing.finalPrice);
    setEtaEstimate(eta.estimatedMinutes);
  }, [pickupLocation, deliveryLocation, testMode.demandFactor, testMode.trafficFactor]);

  const handleCreateOrder = async () => {
    setIsLoading(true);

    try {
      // Mock items
      const items: OrderItem[] = [
        {
          id: 'item-1',
          name: 'X-Burger Especial',
          quantity: 2,
          price: 25.0,
        },
        {
          id: 'item-2',
          name: 'Batata Frita',
          quantity: 1,
          price: 12.0,
        },
      ];

      const orderRequest: CreateOrderRequest = {
        customerId: 'customer-1',
        pickupLocation,
        deliveryLocation,
        pickupAddress: {
          street: pickupAddress,
          city: 'São Paulo',
          state: 'SP',
          zipCode: '01310-100',
          coordinates: pickupLocation,
        },
        deliveryAddress: {
          street: deliveryAddress,
          city: 'São Paulo',
          state: 'SP',
          zipCode: '01305-100',
          coordinates: deliveryLocation,
        },
        items,
        deliveryInstructions: instructions,
        testMode,
      };

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderRequest),
      });

      if (!response.ok) {
        throw new Error('Failed to create order');
      }

      const data = await response.json();

      // Redireciona para página de rastreamento
      router.push(`/track/${data.order.id}`);
    } catch (error) {
      console.error('Error creating order:', error);
      alert('Erro ao criar pedido. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Hero Section */}
        <div className="text-center mb-8">
          <h2 className="text-4xl font-bold text-gray-900 mb-2">
            Peça sua Entrega
          </h2>
          <p className="text-lg text-gray-600">
            Rápido, seguro e rastreável em tempo real
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Formulário */}
          <div className="bg-white rounded-xl shadow-lg p-6 space-y-6">
            <h3 className="text-2xl font-bold text-gray-800">Detalhes do Pedido</h3>

            {/* Endereço de Coleta */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                📍 Endereço de Coleta
              </label>
              <input
                type="text"
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Digite o endereço de coleta"
              />
            </div>

            {/* Endereço de Entrega */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                🎯 Endereço de Entrega
              </label>
              <input
                type="text"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Digite o endereço de entrega"
              />
            </div>

            {/* Instruções */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                📝 Instruções de Entrega (opcional)
              </label>
              <textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Ex: Apartamento 102, interfone quebrado"
                rows={3}
              />
            </div>

            {/* Estimativas */}
            <div className="bg-gradient-to-r from-primary-50 to-primary-100 rounded-lg p-6 space-y-3">
              <h4 className="font-bold text-primary-900 mb-3">📊 Estimativas</h4>

              <div className="flex justify-between items-center">
                <span className="text-gray-700">Preço estimado:</span>
                <span
                  className="text-2xl font-bold text-primary-700"
                  data-testid="price-estimate"
                >
                  {priceEstimate ? formatPrice(priceEstimate) : 'Calculando...'}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-700">Tempo estimado:</span>
                <span
                  className="text-xl font-bold text-primary-700"
                  data-testid="eta-estimate"
                >
                  {etaEstimate ? formatETA(etaEstimate) : 'Calculando...'}
                </span>
              </div>

              {testMode.enabled && (
                <div className="mt-4 pt-4 border-t border-primary-200 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Demand Factor:</span>
                    <span className="font-mono text-yellow-700">
                      {testMode.demandFactor}x
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Traffic Factor:</span>
                    <span className="font-mono text-yellow-700">
                      {testMode.trafficFactor}x
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Botão de Confirmar */}
            <button
              onClick={handleCreateOrder}
              disabled={isLoading}
              className="w-full bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 text-white font-bold py-4 px-6 rounded-lg transition-colors duration-200 text-lg"
              data-testid="confirm-order-button"
            >
              {isLoading ? 'Criando pedido...' : '🚀 Confirmar Pedido'}
            </button>
          </div>

          {/* Mapa */}
          <div className="space-y-4">
            <h3 className="text-2xl font-bold text-gray-800">Visualização da Rota</h3>
            <LiveMap
              clientLocation={pickupLocation}
              driverLocation={deliveryLocation}
              height="600px"
            />
          </div>
        </div>

        {/* Atalhos para Drivers (Link para UI de motorista) */}
        <div className="mt-12 text-center">
          <a
            href="/driver"
            className="text-primary-600 hover:text-primary-700 font-medium"
          >
            🏍️ Acessar Interface de Entregador →
          </a>
        </div>
      </div>

      {/* Test Mode Panel */}
      <GeoMockPanel />
    </>
  );
}
