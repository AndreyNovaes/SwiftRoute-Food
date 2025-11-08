/**
 * Storage Layer - In-Memory Storage with File Persistence Option
 * Para simplificar, usamos armazenamento em memória
 * Em produção, isso seria um banco de dados
 */

import { Order, Driver, Notification, OrderStatus } from './types';
import { promises as fs } from 'fs';
import path from 'path';

// ==================== IN-MEMORY STORES ====================

const orders = new Map<string, Order>();
const drivers = new Map<string, Driver>();
const notifications = new Map<string, Notification>();

// ==================== FILE PERSISTENCE (OPTIONAL) ====================

const STORAGE_DIR = path.join(process.cwd(), 'data');
const ORDERS_FILE = path.join(STORAGE_DIR, 'orders.json');

/**
 * Inicializa o storage (cria diretório se necessário)
 */
export async function initStorage(): Promise<void> {
  try {
    await fs.mkdir(STORAGE_DIR, { recursive: true });
  } catch (error) {
    // Directory already exists
  }
}

/**
 * Salva todos os pedidos em arquivo (opcional, para persistência)
 */
export async function persistOrders(): Promise<void> {
  try {
    const ordersArray = Array.from(orders.values());
    await fs.writeFile(ORDERS_FILE, JSON.stringify(ordersArray, null, 2));
  } catch (error) {
    console.error('Error persisting orders:', error);
  }
}

/**
 * Carrega pedidos do arquivo (opcional)
 */
export async function loadOrders(): Promise<void> {
  try {
    const data = await fs.readFile(ORDERS_FILE, 'utf-8');
    const ordersArray: Order[] = JSON.parse(data);
    ordersArray.forEach((order) => orders.set(order.id, order));
  } catch (error) {
    // File doesn't exist yet, that's okay
  }
}

// ==================== ORDER OPERATIONS ====================

export function createOrder(order: Order): Order {
  orders.set(order.id, order);
  return order;
}

export function getOrder(orderId: string): Order | undefined {
  return orders.get(orderId);
}

export function getAllOrders(): Order[] {
  return Array.from(orders.values());
}

export function getOrdersByStatus(status: OrderStatus): Order[] {
  return Array.from(orders.values()).filter((order) => order.status === status);
}

export function getOrdersByCustomer(customerId: string): Order[] {
  return Array.from(orders.values()).filter(
    (order) => order.customerId === customerId
  );
}

export function getOrdersByDriver(driverId: string): Order[] {
  return Array.from(orders.values()).filter(
    (order) => order.driverId === driverId
  );
}

export function updateOrder(orderId: string, updates: Partial<Order>): Order | undefined {
  const order = orders.get(orderId);
  if (!order) return undefined;

  const updatedOrder = { ...order, ...updates };
  orders.set(orderId, updatedOrder);
  return updatedOrder;
}

export function deleteOrder(orderId: string): boolean {
  return orders.delete(orderId);
}

// ==================== DRIVER OPERATIONS ====================

export function createDriver(driver: Driver): Driver {
  drivers.set(driver.id, driver);
  return driver;
}

export function getDriver(driverId: string): Driver | undefined {
  return drivers.get(driverId);
}

export function getAllDrivers(): Driver[] {
  return Array.from(drivers.values());
}

export function getAvailableDrivers(): Driver[] {
  return Array.from(drivers.values()).filter((driver) => driver.isAvailable);
}

export function updateDriver(driverId: string, updates: Partial<Driver>): Driver | undefined {
  const driver = drivers.get(driverId);
  if (!driver) return undefined;

  const updatedDriver = { ...driver, ...updates };
  drivers.set(driverId, updatedDriver);
  return updatedDriver;
}

// ==================== NOTIFICATION OPERATIONS ====================

export function createNotification(notification: Notification): Notification {
  notifications.set(notification.id, notification);
  return notification;
}

export function getNotification(notificationId: string): Notification | undefined {
  return notifications.get(notificationId);
}

export function getNotificationsByUser(userId: string): Notification[] {
  return Array.from(notifications.values())
    .filter((notif) => notif.userId === userId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export function getNotificationsByOrder(orderId: string): Notification[] {
  return Array.from(notifications.values())
    .filter((notif) => notif.orderId === orderId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export function markNotificationAsRead(notificationId: string): Notification | undefined {
  const notification = notifications.get(notificationId);
  if (!notification) return undefined;

  notification.read = true;
  notifications.set(notificationId, notification);
  return notification;
}

// ==================== UTILITY FUNCTIONS ====================

/**
 * Limpa todos os dados (útil para testes)
 */
export function clearAllData(): void {
  orders.clear();
  drivers.clear();
  notifications.clear();
}

/**
 * Retorna estatísticas do sistema
 */
export function getStats() {
  return {
    totalOrders: orders.size,
    totalDrivers: drivers.size,
    totalNotifications: notifications.size,
    ordersByStatus: {
      pending: getOrdersByStatus(OrderStatus.PENDING_ACCEPTANCE).length,
      accepted: getOrdersByStatus(OrderStatus.ACCEPTED).length,
      enRouteToPickup: getOrdersByStatus(OrderStatus.EN_ROUTE_TO_PICKUP).length,
      pickedUp: getOrdersByStatus(OrderStatus.PICKED_UP).length,
      enRouteToDelivery: getOrdersByStatus(OrderStatus.EN_ROUTE_TO_DELIVERY).length,
      delivered: getOrdersByStatus(OrderStatus.DELIVERED).length,
      cancelled: getOrdersByStatus(OrderStatus.CANCELLED).length,
      cancelledNoDriver: getOrdersByStatus(OrderStatus.CANCELLED_NO_DRIVER).length,
    },
  };
}

/**
 * Cria dados de teste/mock
 * IMPORTANTE PARA QA: Permite popular o sistema com dados de teste
 */
export function seedTestData(): void {
  // Cria alguns motoristas de teste
  const testDrivers: Driver[] = [
    {
      id: 'driver-1',
      name: 'João Silva',
      phone: '+55 11 98888-1111',
      email: 'joao@swiftroute.com',
      vehicleType: 'motorcycle',
      rating: 4.8,
      isAvailable: true,
      currentLocation: { latitude: -23.5505, longitude: -46.6333 }, // São Paulo
    },
    {
      id: 'driver-2',
      name: 'Maria Santos',
      phone: '+55 11 98888-2222',
      email: 'maria@swiftroute.com',
      vehicleType: 'bike',
      rating: 4.9,
      isAvailable: true,
      currentLocation: { latitude: -23.5489, longitude: -46.6388 },
    },
    {
      id: 'driver-3',
      name: 'Pedro Costa',
      phone: '+55 11 98888-3333',
      email: 'pedro@swiftroute.com',
      vehicleType: 'car',
      rating: 4.7,
      isAvailable: false,
      currentLocation: { latitude: -23.5550, longitude: -46.6400 },
    },
  ];

  testDrivers.forEach((driver) => createDriver(driver));

  console.log('✅ Test data seeded successfully');
  console.log(`   - ${testDrivers.length} drivers created`);
}
