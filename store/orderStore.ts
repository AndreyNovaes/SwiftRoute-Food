/**
 * Zustand Store for Order Management
 * Centraliza o estado global relacionado a pedidos e teste
 */

import { create } from 'zustand';
import {
  Order,
  GeoCoordinates,
  TestModeConfig,
  GeoMockState,
  Driver,
} from '@/lib/types';

interface OrderStore {
  // ==================== ORDER STATE ====================
  currentOrder: Order | null;
  setCurrentOrder: (order: Order | null) => void;

  orders: Order[];
  setOrders: (orders: Order[]) => void;
  addOrder: (order: Order) => void;
  updateOrderInList: (orderId: string, updates: Partial<Order>) => void;

  // ==================== DRIVER STATE ====================
  currentDriver: Driver | null;
  setCurrentDriver: (driver: Driver | null) => void;

  // ==================== TEST MODE STATE ====================
  testMode: TestModeConfig;
  setTestMode: (config: Partial<TestModeConfig>) => void;
  toggleTestMode: () => void;

  // ==================== GEO MOCK STATE ====================
  geoMock: GeoMockState;
  setClientLocation: (location: GeoCoordinates) => void;
  setDriverLocation: (location: GeoCoordinates) => void;
  startDriverMovement: () => void;
  stopDriverMovement: () => void;

  // ==================== LOADING STATE ====================
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;

  // ==================== ERROR STATE ====================
  error: string | null;
  setError: (error: string | null) => void;

  // ==================== POLLING STATE ====================
  isPolling: boolean;
  setIsPolling: (polling: boolean) => void;
}

/**
 * Coordenadas padrão (São Paulo - Av. Paulista)
 */
const DEFAULT_CLIENT_LOCATION: GeoCoordinates = {
  latitude: -23.5505,
  longitude: -46.6333,
};

const DEFAULT_DRIVER_LOCATION: GeoCoordinates = {
  latitude: -23.5489,
  longitude: -46.6388,
};

export const useOrderStore = create<OrderStore>((set) => ({
  // ==================== ORDER STATE ====================
  currentOrder: null,
  setCurrentOrder: (order) => set({ currentOrder: order }),

  orders: [],
  setOrders: (orders) => set({ orders }),
  addOrder: (order) => set((state) => ({ orders: [...state.orders, order] })),
  updateOrderInList: (orderId, updates) =>
    set((state) => ({
      orders: state.orders.map((order) =>
        order.id === orderId ? { ...order, ...updates } : order
      ),
      currentOrder:
        state.currentOrder?.id === orderId
          ? { ...state.currentOrder, ...updates }
          : state.currentOrder,
    })),

  // ==================== DRIVER STATE ====================
  currentDriver: null,
  setCurrentDriver: (driver) => set({ currentDriver: driver }),

  // ==================== TEST MODE STATE ====================
  testMode: {
    enabled: false,
    mockGeoLocation: false,
    acceleratedTime: false,
    timeMultiplier: 1,
    demandFactor: 1.0,
    trafficFactor: 1.0,
  },
  setTestMode: (config) =>
    set((state) => ({
      testMode: { ...state.testMode, ...config },
    })),
  toggleTestMode: () =>
    set((state) => ({
      testMode: { ...state.testMode, enabled: !state.testMode.enabled },
    })),

  // ==================== GEO MOCK STATE ====================
  geoMock: {
    clientLocation: DEFAULT_CLIENT_LOCATION,
    driverLocation: DEFAULT_DRIVER_LOCATION,
    isMoving: false,
    movementIntervalMs: 2000, // Atualiza a cada 2 segundos
  },
  setClientLocation: (location) =>
    set((state) => ({
      geoMock: { ...state.geoMock, clientLocation: location },
    })),
  setDriverLocation: (location) =>
    set((state) => ({
      geoMock: { ...state.geoMock, driverLocation: location },
    })),
  startDriverMovement: () =>
    set((state) => ({
      geoMock: { ...state.geoMock, isMoving: true },
    })),
  stopDriverMovement: () =>
    set((state) => ({
      geoMock: { ...state.geoMock, isMoving: false },
    })),

  // ==================== LOADING STATE ====================
  isLoading: false,
  setIsLoading: (loading) => set({ isLoading: loading }),

  // ==================== ERROR STATE ====================
  error: null,
  setError: (error) => set({ error }),

  // ==================== POLLING STATE ====================
  isPolling: false,
  setIsPolling: (polling) => set({ isPolling: polling }),
}));
