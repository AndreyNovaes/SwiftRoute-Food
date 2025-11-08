/**
 * Hook for Polling Order Updates
 * CRITICAL FOR TESTING: Simula atualizações em tempo real
 */

import { useEffect, useRef } from 'react';
import { useOrderStore } from '@/store/orderStore';
import { Order } from '@/lib/types';

interface UseOrderPollingOptions {
  orderId: string;
  intervalMs?: number;
  enabled?: boolean;
  onUpdate?: (order: Order) => void;
  onError?: (error: Error) => void;
}

/**
 * Hook que busca atualizações do pedido periodicamente
 *
 * @param options - Configurações do polling
 *
 * TESTING SCENARIOS:
 * - Deve atualizar o estado quando o backend retornar mudanças
 * - Deve lidar com erros de rede graciosamente
 * - Deve parar o polling quando o componente desmontar
 * - Deve respeitar o flag `enabled` para controle de polling
 */
export function useOrderPolling({
  orderId,
  intervalMs = 3000,
  enabled = true,
  onUpdate,
  onError,
}: UseOrderPollingOptions) {
  const { setCurrentOrder, setError, setIsPolling } = useOrderStore();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!enabled || !orderId) {
      setIsPolling(false);
      return;
    }

    setIsPolling(true);

    const fetchOrder = async () => {
      try {
        const response = await fetch(`/api/orders/${orderId}`);

        if (!response.ok) {
          throw new Error(`Failed to fetch order: ${response.statusText}`);
        }

        const data = await response.json();
        const order: Order = data.order;

        setCurrentOrder(order);

        if (onUpdate) {
          onUpdate(order);
        }

        // Limpa erro anterior se houver
        setError(null);
      } catch (error) {
        console.error('Error polling order:', error);
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        setError(errorMessage);

        if (onError && error instanceof Error) {
          onError(error);
        }
      }
    };

    // Busca imediatamente
    fetchOrder();

    // Configura polling
    intervalRef.current = setInterval(fetchOrder, intervalMs);

    // Cleanup
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setIsPolling(false);
    };
  }, [orderId, intervalMs, enabled, onUpdate, onError, setCurrentOrder, setError, setIsPolling]);

  return {
    isPolling: enabled,
  };
}

/**
 * Hook simplificado para buscar uma vez sem polling
 */
export function useFetchOrder(orderId: string) {
  const { setCurrentOrder, setIsLoading, setError } = useOrderStore();

  const fetchOrder = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/orders/${orderId}`);

      if (!response.ok) {
        throw new Error(`Failed to fetch order: ${response.statusText}`);
      }

      const data = await response.json();
      setCurrentOrder(data.order);
      return data.order;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      setError(errorMessage);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return { fetchOrder };
}
