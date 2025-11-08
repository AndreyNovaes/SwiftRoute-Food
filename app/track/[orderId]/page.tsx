'use client';

/**
 * Client Tracking Page
 * Permite rastrear o pedido em tempo real
 */

import { use, useEffect, useState } from 'react';
import { useOrderStore } from '@/store/orderStore';
import { useOrderPolling } from '@/hooks/useOrderPolling';
import OrderStatusStepper from '@/components/shared/OrderStatusStepper';
import dynamic from 'next/dynamic';
import { formatPrice, formatETA, formatDistance } from '@/lib/pricing';
import { getStatusDisplayText } from '@/lib/state-machine';
import { OrderStatus } from '@/lib/types';
import GeoMockPanel from '@/components/test/GeoMockPanel';

const LiveMap = dynamic(() => import('@/components/map/LiveMap'), {
  ssr: false,
  loading: () => <div className="h-96 bg-gray-200 animate-pulse rounded-lg" />,
});

export default function TrackOrderPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);
  const { currentOrder, geoMock } = useOrderStore();
  const [driverLocation, setDriverLocation] = useState(geoMock.driverLocation);

  // Polling para atualizações do pedido
  useOrderPolling({
    orderId,
    intervalMs: 3000,
    enabled: true,
  });

  // Atualiza localização do driver quando muda no store
  useEffect(() => {
    if (geoMock.isMoving) {
      setDriverLocation(geoMock.driverLocation);
    }
  }, [geoMock.driverLocation, geoMock.isMoving]);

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

  const isDelivered = currentOrder.status === OrderStatus.DELIVERED;
  const isCancelled =
    currentOrder.status === OrderStatus.CANCELLED ||
    currentOrder.status === OrderStatus.CANCELLED_NO_DRIVER;

  return (
    <>
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Rastreamento de Pedido
          </h2>
          <p className="text-gray-600">
            Pedido <span className="font-mono font-bold">#{currentOrder.id}</span>
          </p>
        </div>

        {/* Status Stepper */}
        <div className="mb-8">
          <OrderStatusStepper currentStatus={currentOrder.status} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Mapa - 2 colunas */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-2xl font-bold text-gray-800">
              🗺️ Rastreamento em Tempo Real
            </h3>
            <LiveMap
              clientLocation={currentOrder.deliveryLocation}
              driverLocation={currentOrder.driverId ? driverLocation : undefined}
              height="500px"
            />

            {/* ETA Info */}
            {currentOrder.currentETA && !isDelivered && !isCancelled && (
              <div className="bg-primary-50 border-2 border-primary-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Tempo estimado de chegada:</p>
                    <p className="text-3xl font-bold text-primary-700">
                      {formatETA(currentOrder.currentETA.estimatedMinutes)}
                    </p>
                  </div>
                  <div className="text-5xl animate-pulse-slow">🚚</div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Distância restante:{' '}
                  {formatDistance(currentOrder.currentETA.distanceRemaining)}
                </p>
              </div>
            )}
          </div>

          {/* Informações do Pedido - 1 coluna */}
          <div className="space-y-6">
            {/* Detalhes do Pedido */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h4 className="text-lg font-bold text-gray-800 mb-4">
                📦 Detalhes do Pedido
              </h4>

              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-gray-600">Status:</p>
                  <p className="font-bold text-primary-700">
                    {getStatusDisplayText(currentOrder.status)}
                  </p>
                </div>

                <div>
                  <p className="text-gray-600">Preço Total:</p>
                  <p className="font-bold text-lg">
                    {formatPrice(currentOrder.pricing.finalPrice)}
                  </p>
                </div>

                <div>
                  <p className="text-gray-600">Criado em:</p>
                  <p className="font-medium">
                    {new Date(currentOrder.createdAt).toLocaleString('pt-BR')}
                  </p>
                </div>

                {currentOrder.acceptedAt && (
                  <div>
                    <p className="text-gray-600">Aceito em:</p>
                    <p className="font-medium">
                      {new Date(currentOrder.acceptedAt).toLocaleString('pt-BR')}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Items */}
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
                        Quantidade: {item.quantity}
                      </p>
                    </div>
                    <p className="font-bold">{formatPrice(item.price)}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Endereços */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h4 className="text-lg font-bold text-gray-800 mb-4">📍 Endereços</h4>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-gray-600 font-medium">Coleta:</p>
                  <p className="text-gray-800">{currentOrder.pickupAddress.street}</p>
                </div>
                <div>
                  <p className="text-gray-600 font-medium">Entrega:</p>
                  <p className="text-gray-800">
                    {currentOrder.deliveryAddress.street}
                  </p>
                </div>
                {currentOrder.deliveryInstructions && (
                  <div>
                    <p className="text-gray-600 font-medium">Instruções:</p>
                    <p className="text-gray-800 italic">
                      {currentOrder.deliveryInstructions}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Histórico */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h4 className="text-lg font-bold text-gray-800 mb-4">📋 Histórico</h4>
              <div className="space-y-2">
                {currentOrder.statusHistory.map((entry, index) => (
                  <div
                    key={index}
                    className="border-l-4 border-primary-500 pl-3 py-2"
                  >
                    <p className="font-medium text-sm">
                      {getStatusDisplayText(entry.status)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(entry.timestamp).toLocaleString('pt-BR')}
                    </p>
                    {entry.notes && (
                      <p className="text-xs text-gray-600 italic mt-1">
                        {entry.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        {!isDelivered && !isCancelled && (
          <div className="mt-8 flex justify-center">
            <button
              onClick={() => {
                if (
                  confirm('Tem certeza que deseja cancelar este pedido?')
                ) {
                  fetch(`/api/orders/${orderId}`, { method: 'DELETE' })
                    .then(() => window.location.reload())
                    .catch((err) => alert('Erro ao cancelar pedido'));
                }
              }}
              className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg"
            >
              ❌ Cancelar Pedido
            </button>
          </div>
        )}

        {/* Success Message */}
        {isDelivered && (
          <div className="mt-8 bg-green-50 border-2 border-green-300 rounded-xl p-8 text-center">
            <div className="text-6xl mb-4">🎉</div>
            <h3 className="text-2xl font-bold text-green-700 mb-2">
              Pedido Entregue!
            </h3>
            <p className="text-green-600">Obrigado por usar a SwiftRoute!</p>
          </div>
        )}
      </div>

      {/* Test Mode Panel */}
      <GeoMockPanel />
    </>
  );
}
