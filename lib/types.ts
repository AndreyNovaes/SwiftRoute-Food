/**
 * Core Types for SwiftRoute Logistics Platform
 * Designed for comprehensive QA testing scenarios
 */

// ==================== GEOLOCATION TYPES ====================

export interface GeoCoordinates {
  latitude: number;
  longitude: number;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  coordinates: GeoCoordinates;
}

// ==================== ORDER STATE MACHINE ====================

/**
 * Estados possíveis do pedido - Máquina de Estados Rigorosa
 * Transições inválidas devem ser rejeitadas pela API
 */
export enum OrderStatus {
  PENDING_ACCEPTANCE = 'PENDING_ACCEPTANCE',
  ACCEPTED = 'ACCEPTED',
  EN_ROUTE_TO_PICKUP = 'EN_ROUTE_TO_PICKUP',
  PICKED_UP = 'PICKED_UP',
  EN_ROUTE_TO_DELIVERY = 'EN_ROUTE_TO_DELIVERY',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
  CANCELLED_NO_DRIVER = 'CANCELLED_NO_DRIVER',
}

/**
 * Mapeamento de transições válidas da máquina de estados
 */
export const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING_ACCEPTANCE]: [
    OrderStatus.ACCEPTED,
    OrderStatus.CANCELLED,
    OrderStatus.CANCELLED_NO_DRIVER,
  ],
  [OrderStatus.ACCEPTED]: [
    OrderStatus.EN_ROUTE_TO_PICKUP,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.EN_ROUTE_TO_PICKUP]: [
    OrderStatus.PICKED_UP,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.PICKED_UP]: [
    OrderStatus.EN_ROUTE_TO_DELIVERY,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.EN_ROUTE_TO_DELIVERY]: [
    OrderStatus.DELIVERED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.DELIVERED]: [], // Estado final
  [OrderStatus.CANCELLED]: [], // Estado final
  [OrderStatus.CANCELLED_NO_DRIVER]: [], // Estado final
};

// ==================== USER TYPES ====================

export interface User {
  id: string;
  name: string;
  phone: string;
  email: string;
  currentLocation?: GeoCoordinates;
}

export interface Driver extends User {
  vehicleType: 'bike' | 'motorcycle' | 'car';
  rating: number;
  isAvailable: boolean;
}

// ==================== ORDER TYPES ====================

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

export interface PricingFactors {
  basePrice: number;
  distanceInKm: number;
  demandFactor: number; // 1.0 = normal, > 1.0 = surge pricing
  finalPrice: number;
}

export interface ETACalculation {
  estimatedMinutes: number;
  trafficFactor: number; // 1.0 = normal, > 1.0 = slow traffic
  distanceRemaining: number;
  calculatedAt: string; // ISO timestamp
}

export interface Order {
  id: string;
  customerId: string;
  driverId?: string;

  // Locations
  pickupLocation: GeoCoordinates;
  deliveryLocation: GeoCoordinates;
  pickupAddress: Address;
  deliveryAddress: Address;

  // Items (simulado - pode ser um restaurante)
  items: OrderItem[];

  // Status
  status: OrderStatus;
  statusHistory: StatusHistoryEntry[];

  // Pricing & ETA
  pricing: PricingFactors;
  currentETA?: ETACalculation;

  // Timestamps
  createdAt: string;
  acceptedAt?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
  cancelledAt?: string;

  // Notes
  deliveryInstructions?: string;
  cancellationReason?: string;

  // Rating (após entrega)
  rating?: number;
  feedback?: string;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  timestamp: string;
  triggeredBy: 'customer' | 'driver' | 'system';
  notes?: string;
}

// ==================== NOTIFICATION TYPES ====================

export interface Notification {
  id: string;
  orderId: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export enum NotificationType {
  ORDER_CREATED = 'ORDER_CREATED',
  ORDER_ACCEPTED = 'ORDER_ACCEPTED',
  DRIVER_EN_ROUTE = 'DRIVER_EN_ROUTE',
  DRIVER_ARRIVED = 'DRIVER_ARRIVED',
  ORDER_PICKED_UP = 'ORDER_PICKED_UP',
  ORDER_DELIVERED = 'ORDER_DELIVERED',
  ORDER_CANCELLED = 'ORDER_CANCELLED',
  NO_DRIVER_AVAILABLE = 'NO_DRIVER_AVAILABLE',
}

// ==================== TEST MODE TYPES ====================

/**
 * Configurações para o modo de teste - permite controle total da aplicação
 */
export interface TestModeConfig {
  enabled: boolean;
  mockGeoLocation: boolean;
  acceleratedTime: boolean; // Acelera timeouts para teste
  timeMultiplier: number; // Ex: 10 = 1 segundo real = 10 segundos no sistema
  demandFactor: number;
  trafficFactor: number;
}

export interface GeoMockState {
  clientLocation: GeoCoordinates;
  driverLocation: GeoCoordinates;
  isMoving: boolean;
  movementIntervalMs: number;
}

// ==================== API REQUEST/RESPONSE TYPES ====================

export interface CreateOrderRequest {
  customerId: string;
  pickupLocation: GeoCoordinates;
  deliveryLocation: GeoCoordinates;
  pickupAddress: Address;
  deliveryAddress: Address;
  items: OrderItem[];
  deliveryInstructions?: string;
  testMode?: TestModeConfig;
}

export interface CreateOrderResponse {
  order: Order;
  success: boolean;
  message?: string;
}

export interface UpdateOrderStatusRequest {
  newStatus: OrderStatus;
  driverId?: string;
  notes?: string;
  triggeredBy: 'customer' | 'driver' | 'system';
}

export interface UpdateOrderStatusResponse {
  order: Order;
  success: boolean;
  message?: string;
  notifications?: Notification[];
}

export interface PriceEstimateRequest {
  pickupLocation: GeoCoordinates;
  deliveryLocation: GeoCoordinates;
  demandFactor?: number;
}

export interface PriceEstimateResponse {
  pricing: PricingFactors;
  eta: ETACalculation;
}

// ==================== ERROR TYPES ====================

export class InvalidStateTransitionError extends Error {
  constructor(
    public currentStatus: OrderStatus,
    public attemptedStatus: OrderStatus
  ) {
    super(
      `Invalid state transition from ${currentStatus} to ${attemptedStatus}`
    );
    this.name = 'InvalidStateTransitionError';
  }
}

export class OrderNotFoundError extends Error {
  constructor(public orderId: string) {
    super(`Order ${orderId} not found`);
    this.name = 'OrderNotFoundError';
  }
}

export class DriverNotFoundError extends Error {
  constructor(public driverId: string) {
    super(`Driver ${driverId} not found`);
    this.name = 'DriverNotFoundError';
  }
}
