'use client';

/**
 * Driver Main Page - Available Orders
 * Mostra pedidos disponíveis para aceitar
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Order, OrderStatus } from '@/lib/types';
import { formatPrice, formatDistance, calculateDistance } from '@/lib/pricing';
import { useOrderStore } from '@/store/orderStore';
import GeoMockPanel from '@/components/test/GeoMockPanel';

export default function DriverHomePage() {
  const router = useRouter();
  const { geoMock } = useOrderStore();
  const [availableOrders, setAvailableOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Busca pedidos disponíveis
  useEffect(() => {
    fetchAvailableOrders();
    const interval = setInterval(fetchAvailableOrders, 5000); // Atualiza a cada 5s
    return () => clearInterval(interval);
  }, []);

  const fetchAvailableOrders = async () => {
    try {
      const response = await fetch(
        `/api/orders?status=${OrderStatus.PENDING_ACCEPTANCE}`
      );
      const data = await response.json();
      setAvailableOrders(data.orders || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAcceptOrder = async (orderId: string) => {
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newStatus: OrderStatus.ACCEPTED,
          driverId: 'driver-1',
          triggeredBy: 'driver',
          notes: 'Pedido aceito pelo motorista',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to accept order');
      }

      // Redireciona para página de entrega ativa
      router.push(`/driver/active-delivery/${orderId}`);
    } catch (error) {
      console.error('Error accepting order:', error);
      alert('Erro ao aceitar pedido. Tente novamente.');
    }
  };

  if (isLoading) {
    return (
      <>
        <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
          <div className="bg-white rounded-xl shadow-lg p-8 text-center">
            <div className="animate-spin text-6xl mb-4">⏳</div>
            <p className="text-xl text-gray-600">Carregando pedidos...</p>
          </div>
        </div>
        <GeoMockPanel />
      </>
    );
  }

  return (
    <>
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Pedidos Disponíveis
          </h2>
          <p className="text-gray-600">
            {availableOrders.length} pedido(s) aguardando aceitação
          </p>
        </div>

        {/* Lista de Pedidos */}
        {availableOrders.length === 0 ? (
          <div className="bg-white rounded-xl shadow-lg p-12 text-center">
            <div className="text-6xl mb-4">📭</div>
            <h3 className="text-2xl font-bold text-gray-700 mb-2">
              Nenhum pedido disponível
            </h3>
            <p className="text-gray-500">
              Aguardando novos pedidos na sua área...
            </p>
            <p className="text-sm text-gray-400 mt-4">
              (Crie um pedido na{' '}
              <a href="/" className="text-primary-600 hover:underline">
                interface do cliente
              </a>
              )
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {availableOrders.map((order) => {
              const distanceToPickup = calculateDistance(
                geoMock.driverLocation,
                order.pickupLocation
              );

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-200 overflow-hidden border-2 border-transparent hover:border-green-500"
                  data-testid={`order-card-${order.id}`}
                >
                  <div className="bg-gradient-to-r from-green-500 to-green-600 px-6 py-4 text-white">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-sm opacity-90">Pedido</p>
                        <p className="font-mono font-bold text-lg">
                          #{order.id.split('-')[1]}
                        </p>
                      </div>
                      <div className="text-3xl">📦</div>
                    </div>
                  </div>

                  <div className="p-6 space-y-4">
                    {/* Ganho */}
                    <div className="bg-green-50 rounded-lg p-4 text-center">
                      <p className="text-sm text-gray-600">Você ganha:</p>
                      <p className="text-3xl font-bold text-green-700">
                        {formatPrice(order.pricing.finalPrice)}
                      </p>
                    </div>

                    {/* Distância */}
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Distância até coleta:</span>
                        <span className="font-bold">
                          {formatDistance(distanceToPickup)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Distância da entrega:</span>
                        <span className="font-bold">
                          {formatDistance(order.pricing.distanceInKm)}
                        </span>
                      </div>
                    </div>

                    {/* Endereços */}
                    <div className="space-y-2 text-sm border-t pt-4">
                      <div>
                        <p className="text-gray-500 text-xs">📍 Coleta:</p>
                        <p className="font-medium truncate">
                          {order.pickupAddress.street}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500 text-xs">🎯 Entrega:</p>
                        <p className="font-medium truncate">
                          {order.deliveryAddress.street}
                        </p>
                      </div>
                    </div>

                    {/* Itens */}
                    <div className="border-t pt-4">
                      <p className="text-xs text-gray-500 mb-2">Itens:</p>
                      <div className="space-y-1">
                        {order.items.slice(0, 2).map((item) => (
                          <p key={item.id} className="text-sm">
                            • {item.quantity}x {item.name}
                          </p>
                        ))}
                        {order.items.length > 2 && (
                          <p className="text-xs text-gray-500">
                            +{order.items.length - 2} item(s) mais
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Tempo */}
                    <div className="text-xs text-gray-500">
                      Criado há{' '}
                      {Math.floor(
                        (Date.now() - new Date(order.createdAt).getTime()) /
                          1000 / 60
                      )}{' '}
                      minuto(s)
                    </div>

                    {/* Botão Aceitar */}
                    <button
                      onClick={() => handleAcceptOrder(order.id)}
                      className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200"
                      data-testid={`accept-order-${order.id}`}
                    >
                      ✅ Aceitar Pedido
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Link para Cliente */}
        <div className="mt-12 text-center">
          <a
            href="/"
            className="text-green-600 hover:text-green-700 font-medium"
          >
            👤 Acessar Interface de Cliente →
          </a>
        </div>
      </div>

      {/* Test Mode Panel */}
      <GeoMockPanel />
    </>
  );
}
