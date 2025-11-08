/**
 * API Route: /api/orders/[orderId]
 * Handles fetching and updating specific orders
 * CRITICAL FOR QA: State machine validation happens here
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  UpdateOrderStatusRequest,
  UpdateOrderStatusResponse,
  Order,
  InvalidStateTransitionError,
  OrderNotFoundError,
} from '@/lib/types';
import {
  transitionOrderState,
  createNotificationsForTransition,
} from '@/lib/state-machine';
import {
  getOrder,
  updateOrder,
  createNotification,
} from '@/lib/storage';
import { recalculateETAFromCurrentPosition } from '@/lib/pricing';

/**
 * GET /api/orders/[orderId]
 * Busca um pedido específico
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const orderId = params.orderId;

    const order = getOrder(orderId);

    if (!order) {
      throw new OrderNotFoundError(orderId);
    }

    return NextResponse.json({
      order,
      success: true,
    });
  } catch (error) {
    console.error('Error fetching order:', error);

    if (error instanceof OrderNotFoundError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 404 }
      );
    }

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
 * PUT /api/orders/[orderId]
 * Atualiza o status de um pedido
 * IMPORTANT: Valida transições de estado usando a state machine
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const orderId = params.orderId;
    const body: UpdateOrderStatusRequest = await request.json();

    const { newStatus, driverId, notes, triggeredBy } = body;

    // Busca o pedido atual
    const currentOrder = getOrder(orderId);

    if (!currentOrder) {
      throw new OrderNotFoundError(orderId);
    }

    const oldStatus = currentOrder.status;

    // Tenta transicionar o estado (vai lançar erro se inválido)
    const updatedOrder = transitionOrderState(
      currentOrder,
      newStatus,
      triggeredBy,
      notes
    );

    // Se um driverId foi fornecido, atualiza
    if (driverId) {
      updatedOrder.driverId = driverId;
    }

    // Salva o pedido atualizado
    const savedOrder = updateOrder(orderId, updatedOrder);

    if (!savedOrder) {
      throw new Error('Failed to update order');
    }

    // Cria notificações para a transição
    const notifications = createNotificationsForTransition(
      savedOrder,
      oldStatus,
      newStatus
    );

    // Salva as notificações
    notifications.forEach((notif) => createNotification(notif));

    const response: UpdateOrderStatusResponse = {
      order: savedOrder,
      success: true,
      notifications,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error updating order:', error);

    // Tratamento especial para transições de estado inválidas
    if (error instanceof InvalidStateTransitionError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
          currentStatus: error.currentStatus,
          attemptedStatus: error.attemptedStatus,
        },
        { status: 409 } // 409 Conflict
      );
    }

    if (error instanceof OrderNotFoundError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 404 }
      );
    }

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
 * PATCH /api/orders/[orderId]
 * Atualiza campos específicos do pedido (ex: localização do driver)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const orderId = params.orderId;
    const body = await request.json();

    const currentOrder = getOrder(orderId);

    if (!currentOrder) {
      throw new OrderNotFoundError(orderId);
    }

    // Permite atualizar localização do driver e recalcular ETA
    if (body.driverLocation) {
      const newETA = recalculateETAFromCurrentPosition(
        body.driverLocation,
        currentOrder.deliveryLocation,
        body.trafficFactor || 1.0
      );

      body.currentETA = newETA;
    }

    const updatedOrder = updateOrder(orderId, body);

    if (!updatedOrder) {
      throw new Error('Failed to update order');
    }

    return NextResponse.json({
      order: updatedOrder,
      success: true,
    });
  } catch (error) {
    console.error('Error patching order:', error);

    if (error instanceof OrderNotFoundError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 404 }
      );
    }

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
 * DELETE /api/orders/[orderId]
 * Cancela um pedido (helper para testes)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const orderId = params.orderId;

    const currentOrder = getOrder(orderId);

    if (!currentOrder) {
      throw new OrderNotFoundError(orderId);
    }

    // Usa o endpoint PUT para transicionar para CANCELLED
    const updatedOrder = transitionOrderState(
      currentOrder,
      'CANCELLED' as any,
      'system',
      'Cancelled via DELETE request'
    );

    const savedOrder = updateOrder(orderId, updatedOrder);

    return NextResponse.json({
      order: savedOrder,
      success: true,
      message: 'Order cancelled successfully',
    });
  } catch (error) {
    console.error('Error deleting order:', error);

    if (error instanceof OrderNotFoundError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
