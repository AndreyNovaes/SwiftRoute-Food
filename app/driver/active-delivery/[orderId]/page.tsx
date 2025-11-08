'use client';

/**
 * Driver Active Delivery Page
 * Gerencia entrega ativa com botões para atualizar status
 */

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useOrderStore } from '@/store/orderStore';
import { useOrderPolling } from '@/hooks/useOrderPolling';
import { OrderStatus } from '@/lib/types';
import { getAvailableTransitions, getStatusDisplayText } from '@/lib/state-machine';
import { formatPrice, formatDistance } from '@/lib/pricing';
import dynamic from 'next/dynamic';
import GeoMockPanel from '@/components/test/GeoMockPanel';

const LiveMap = dynamic(() => import('@/components/map/LiveMap'), {
  ssr: false,
  loading: () => <div className="h-96 bg-gray-200 animate-pulse rounded-lg" />,
});

export default function ActiveDeliveryPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);
  const router = useRouter();
  const { currentOrder, geoMock } = useOrderStore();
  const [isUpdating, setIsUpdating] = useState(false);

  // Polling para atualizações do pedido
  useOrderPolling({
    orderId,
    intervalMs: 3000,
    enabled: true,
  });

  const handleUpdateStatus = async (newStatus: OrderStatus, notes?: string) => {
    setIsUpdating(true);

    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newStatus,
          triggeredBy: 'driver',
          notes,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to update status');
      }

      // Se o pedido foi entregue, volta para a lista
      if (newStatus === OrderStatus.DELIVERED) {
        alert('🎉 Pedido entregue com sucesso!');
        router.push('/driver');
      }
    } catch (error) {
      console.error('Error updating status:', error);
      alert(
        `Erro ao atualizar status: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      );
    } finally {
      setIsUpdating(false);
    }
  };

  if (!currentOrder) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="animate-spin text-6xl mb-4">⏳</div>
          <p className="text-xl text-gray-600">Carregando pedido...</p>
        </div>
      </div>
    );
  }

  const availableTransitions = getAvailableTransitions(currentOrder.status);

  return (
    <>
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              Entrega Ativa
            </h2>
            <p className="text-gray-600">
              Pedido <span className="font-mono font-bold">#{currentOrder.id}</span>
            </p>
          </div>
          <button
            onClick={() => router.push('/driver')}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg font-medium"
          >
            ← Voltar
          </button>
        </div>

        {/* Status Atual */}
        <div className="mb-6 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">Status Atual:</p>
              <p className="text-2xl font-bold">
                {getStatusDisplayText(currentOrder.status)}
              </p>
            </div>
            <div className="text-5xl">🚚</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Mapa - 2 colunas */}
          <div className="lg:col-span-2 space-y-6">
            <h3 className="text-2xl font-bold text-gray-800">🗺️ Navegação</h3>
            <LiveMap
              clientLocation={currentOrder.deliveryLocation}
              driverLocation={geoMock.driverLocation}
              pickupLocation={currentOrder.pickupLocation}
              height="500px"
            />

            {/* Botões de Ação */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h4 className="text-lg font-bold text-gray-800 mb-4">
                🎮 Ações Disponíveis
              </h4>

              <div className="space-y-3">
                {/* Botão EN_ROUTE_TO_PICKUP */}
                {currentOrder.status === OrderStatus.ACCEPTED && (
                  <button
                    onClick={() =>
                      handleUpdateStatus(
                        OrderStatus.EN_ROUTE_TO_PICKUP,
                        'Indo buscar o pedido'
                      )
                    }
                    disabled={isUpdating}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-4 px-6 rounded-lg transition-colors duration-200"
                    data-testid="mark-en-route-pickup-button"
                  >
                    🚗 Indo para Coleta
                  </button>
                )}

                {/* Botão PICKED_UP */}
                {currentOrder.status === OrderStatus.EN_ROUTE_TO_PICKUP && (
                  <button
                    onClick={() =>
                      handleUpdateStatus(
                        OrderStatus.PICKED_UP,
                        'Pedido coletado'
                      )
                    }
                    disabled={isUpdating}
                    className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-bold py-4 px-6 rounded-lg transition-colors duration-200"
                    data-testid="mark-picked-up-button"
                  >
                    📦 Marcar como Coletado
                  </button>
                )}

                {/* Botão EN_ROUTE_TO_DELIVERY */}
                {currentOrder.status === OrderStatus.PICKED_UP && (
                  <button
                    onClick={() =>
                      handleUpdateStatus(
                        OrderStatus.EN_ROUTE_TO_DELIVERY,
                        'Indo entregar o pedido'
                      )
                    }
                    disabled={isUpdating}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-4 px-6 rounded-lg transition-colors duration-200"
                    data-testid="mark-en-route-delivery-button"
                  >
                    🏍️ Indo para Entrega
                  </button>
                )}

                {/* Botão DELIVERED */}
                {currentOrder.status === OrderStatus.EN_ROUTE_TO_DELIVERY && (
                  <button
                    onClick={() =>
                      handleUpdateStatus(
                        OrderStatus.DELIVERED,
                        'Pedido entregue ao cliente'
                      )
                    }
                    disabled={isUpdating}
                    className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-bold py-4 px-6 rounded-lg transition-colors duration-200"
                    data-testid="mark-delivered-button"
                  >
                    ✅ Finalizar Entrega
                  </button>
                )}

                {/* Botão Cancelar */}
                {availableTransitions.includes(OrderStatus.CANCELLED) && (
                  <button
                    onClick={() => {
                      if (
                        confirm('Tem certeza que deseja cancelar este pedido?')
                      ) {
                        handleUpdateStatus(
                          OrderStatus.CANCELLED,
                          'Cancelado pelo motorista'
                        );
                      }
                    }}
                    disabled={isUpdating}
                    className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200"
                  >
                    ❌ Cancelar Pedido
                  </button>
                )}
              </div>

              {isUpdating && (
                <div className="mt-4 text-center text-gray-600">
                  <div className="animate-spin inline-block text-2xl">⏳</div>
                  <p className="mt-2">Atualizando status...</p>
                </div>
              )}
            </div>
          </div>

          {/* Informações - 1 coluna */}
          <div className="space-y-6">
            {/* Ganho */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h4 className="text-lg font-bold text-gray-800 mb-4">
                💰 Ganho desta Entrega
              </h4>
              <div className="text-center bg-green-50 rounded-lg p-6">
                <p className="text-4xl font-bold text-green-700">
                  {formatPrice(currentOrder.pricing.finalPrice)}
                </p>
              </div>
            </div>

            {/* Endereços */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h4 className="text-lg font-bold text-gray-800 mb-4">
                📍 Endereços
              </h4>
              <div className="space-y-4 text-sm">
                <div className="border-l-4 border-blue-500 pl-3">
                  <p className="text-gray-600 font-medium">🏪 Coleta:</p>
                  <p className="text-gray-800 font-bold">
                    {currentOrder.pickupAddress.street}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {currentOrder.pickupLocation.latitude.toFixed(4)},{' '}
                    {currentOrder.pickupLocation.longitude.toFixed(4)}
                  </p>
                </div>
                <div className="border-l-4 border-green-500 pl-3">
                  <p className="text-gray-600 font-medium">🎯 Entrega:</p>
                  <p className="text-gray-800 font-bold">
                    {currentOrder.deliveryAddress.street}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {currentOrder.deliveryLocation.latitude.toFixed(4)},{' '}
                    {currentOrder.deliveryLocation.longitude.toFixed(4)}
                  </p>
                </div>
                {currentOrder.deliveryInstructions && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
                    <p className="text-gray-600 font-medium text-xs mb-1">
                      📝 Instruções:
                    </p>
                    <p className="text-gray-800 italic">
                      {currentOrder.deliveryInstructions}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Itens */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h4 className="text-lg font-bold text-gray-800 mb-4">🍔 Itens</h4>
              <div className="space-y-2">
                {currentOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between items-center border-b border-gray-100 pb-2"
                  >
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-gray-500">
                        Qtd: {item.quantity}
                      </p>
                    </div>
                    <p className="font-bold">{formatPrice(item.price)}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Distância */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h4 className="text-lg font-bold text-gray-800 mb-4">
                📏 Distâncias
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Distância total:</span>
                  <span className="font-bold">
                    {formatDistance(currentOrder.pricing.distanceInKm)}
                  </span>
                </div>
                {currentOrder.currentETA && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Restante:</span>
                    <span className="font-bold">
                      {formatDistance(
                        currentOrder.currentETA.distanceRemaining
                      )}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Test Mode Panel */}
      <GeoMockPanel />
    </>
  );
}
