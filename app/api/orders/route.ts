/**
 * API Route: /api/orders
 * Handles order creation and listing
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  CreateOrderRequest,
  CreateOrderResponse,
  Order,
  OrderStatus,
  StatusHistoryEntry,
} from '@/lib/types';
import { calculatePriceForRoute, calculateETAForRoute } from '@/lib/pricing';
import { createOrder, getAllOrders, getOrdersByStatus, seedTestData } from '@/lib/storage';

/**
 * POST /api/orders
 * Cria um novo pedido
 */
export async function POST(request: NextRequest) {
  try {
    const body: CreateOrderRequest = await request.json();

    const {
      customerId,
      pickupLocation,
      deliveryLocation,
      pickupAddress,
      deliveryAddress,
      items,
      deliveryInstructions,
      testMode,
    } = body;

    // Validações básicas
    if (!customerId || !pickupLocation || !deliveryLocation) {
      return NextResponse.json(
        { success: false, message: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Calcula preço e ETA
    const demandFactor = testMode?.demandFactor || 1.0;
    const trafficFactor = testMode?.trafficFactor || 1.0;

    const pricing = calculatePriceForRoute(
      pickupLocation,
      deliveryLocation,
      demandFactor
    );

    const eta = calculateETAForRoute(
      pickupLocation,
      deliveryLocation,
      trafficFactor
    );

    // Cria o pedido
    const now = new Date().toISOString();
    const orderId = `order-${Date.now()}`;

    const initialStatus: StatusHistoryEntry = {
      status: OrderStatus.PENDING_ACCEPTANCE,
      timestamp: now,
      triggeredBy: 'customer',
    };

    const order: Order = {
      id: orderId,
      customerId,
      pickupLocation,
      deliveryLocation,
      pickupAddress,
      deliveryAddress,
      items,
      status: OrderStatus.PENDING_ACCEPTANCE,
      statusHistory: [initialStatus],
      pricing,
      currentETA: eta,
      createdAt: now,
      deliveryInstructions,
    };

    // Salva o pedido
    const createdOrder = createOrder(order);

    // Simula timeout de aceitação (se testMode.acceleratedTime, usa tempo reduzido)
    const timeoutMs = testMode?.acceleratedTime
      ? 10000 // 10 segundos em modo de teste
      : 60000; // 60 segundos normal

    // TODO: Em produção, isso seria feito por um job worker
    // Por ora, simulamos com setTimeout
    setTimeout(() => {
      // Implementar lógica de timeout aqui se necessário
      console.log(`Order ${orderId} timeout check at ${timeoutMs}ms`);
    }, timeoutMs);

    const response: CreateOrderResponse = {
      order: createdOrder,
      success: true,
    };

    return NextResponse.json(response, { status: 201 });
  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/orders
 * Lista pedidos (pode filtrar por status via query param)
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status') as OrderStatus | null;
    const seed = searchParams.get('seed'); // ?seed=true para popular dados de teste

    // Seed test data se solicitado
    if (seed === 'true') {
      seedTestData();
    }

    let orders: Order[];

    if (status) {
      orders = getOrdersByStatus(status);
    } else {
      orders = getAllOrders();
    }

    return NextResponse.json({
      orders,
      success: true,
      count: orders.length,
    });
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
