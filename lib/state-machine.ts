/**
 * State Machine Logic for Order Status Transitions
 * CRITICAL FOR QA TESTING: Enforces strict state transition rules
 */

import {
  Order,
  OrderStatus,
  VALID_TRANSITIONS,
  InvalidStateTransitionError,
  StatusHistoryEntry,
  Notification,
  NotificationType,
} from './types';

/**
 * Valida se uma transição de estado é permitida
 * @throws InvalidStateTransitionError se a transição for inválida
 */
export function validateStateTransition(
  currentStatus: OrderStatus,
  newStatus: OrderStatus
): boolean {
  const allowedTransitions = VALID_TRANSITIONS[currentStatus];

  if (!allowedTransitions.includes(newStatus)) {
    throw new InvalidStateTransitionError(currentStatus, newStatus);
  }

  return true;
}

/**
 * Retorna todas as transições válidas a partir do estado atual
 */
export function getAvailableTransitions(
  currentStatus: OrderStatus
): OrderStatus[] {
  return VALID_TRANSITIONS[currentStatus];
}

/**
 * Verifica se um estado é final (não permite mais transições)
 */
export function isFinalState(status: OrderStatus): boolean {
  return VALID_TRANSITIONS[status].length === 0;
}

/**
 * Transiciona o pedido para um novo estado
 * Adiciona entrada no histórico e retorna o pedido atualizado
 */
export function transitionOrderState(
  order: Order,
  newStatus: OrderStatus,
  triggeredBy: 'customer' | 'driver' | 'system',
  notes?: string
): Order {
  // Valida a transição
  validateStateTransition(order.status, newStatus);

  const now = new Date().toISOString();

  // Cria entrada no histórico
  const historyEntry: StatusHistoryEntry = {
    status: newStatus,
    timestamp: now,
    triggeredBy,
    notes,
  };

  // Atualiza timestamps específicos
  const updatedOrder: Order = {
    ...order,
    status: newStatus,
    statusHistory: [...order.statusHistory, historyEntry],
  };

  // Atualiza campos de timestamp específicos
  switch (newStatus) {
    case OrderStatus.ACCEPTED:
      updatedOrder.acceptedAt = now;
      break;
    case OrderStatus.PICKED_UP:
      updatedOrder.pickedUpAt = now;
      break;
    case OrderStatus.DELIVERED:
      updatedOrder.deliveredAt = now;
      break;
    case OrderStatus.CANCELLED:
    case OrderStatus.CANCELLED_NO_DRIVER:
      updatedOrder.cancelledAt = now;
      updatedOrder.cancellationReason = notes;
      break;
  }

  return updatedOrder;
}

/**
 * Cria notificações baseadas em transições de estado
 * IMPORTANTE PARA TESTE: Permite que QA valide que eventos foram disparados
 */
export function createNotificationsForTransition(
  order: Order,
  oldStatus: OrderStatus,
  newStatus: OrderStatus
): Notification[] {
  const notifications: Notification[] = [];
  const now = new Date().toISOString();

  // Notificação para o cliente
  const clientNotification: Notification = {
    id: `notif-${Date.now()}-client`,
    orderId: order.id,
    userId: order.customerId,
    timestamp: now,
    read: false,
    type: getNotificationType(newStatus),
    ...getNotificationContent(newStatus, 'client'),
  };

  notifications.push(clientNotification);

  // Notificação para o motorista (se existir)
  if (order.driverId) {
    const driverNotification: Notification = {
      id: `notif-${Date.now()}-driver`,
      orderId: order.id,
      userId: order.driverId,
      timestamp: now,
      read: false,
      type: getNotificationType(newStatus),
      ...getNotificationContent(newStatus, 'driver'),
    };

    notifications.push(driverNotification);
  }

  return notifications;
}

/**
 * Mapeia status do pedido para tipo de notificação
 */
function getNotificationType(status: OrderStatus): NotificationType {
  const mapping: Record<OrderStatus, NotificationType> = {
    [OrderStatus.PENDING_ACCEPTANCE]: NotificationType.ORDER_CREATED,
    [OrderStatus.ACCEPTED]: NotificationType.ORDER_ACCEPTED,
    [OrderStatus.EN_ROUTE_TO_PICKUP]: NotificationType.DRIVER_EN_ROUTE,
    [OrderStatus.PICKED_UP]: NotificationType.ORDER_PICKED_UP,
    [OrderStatus.EN_ROUTE_TO_DELIVERY]: NotificationType.DRIVER_EN_ROUTE,
    [OrderStatus.DELIVERED]: NotificationType.ORDER_DELIVERED,
    [OrderStatus.CANCELLED]: NotificationType.ORDER_CANCELLED,
    [OrderStatus.CANCELLED_NO_DRIVER]: NotificationType.NO_DRIVER_AVAILABLE,
  };

  return mapping[status];
}

/**
 * Gera conteúdo da notificação baseado no status e destinatário
 */
function getNotificationContent(
  status: OrderStatus,
  recipient: 'client' | 'driver'
): { title: string; message: string } {
  const contentMap: Record<
    OrderStatus,
    Record<'client' | 'driver', { title: string; message: string }>
  > = {
    [OrderStatus.PENDING_ACCEPTANCE]: {
      client: {
        title: 'Pedido Criado',
        message: 'Procurando um entregador para você...',
      },
      driver: {
        title: 'Novo Pedido Disponível',
        message: 'Um novo pedido está disponível na sua área',
      },
    },
    [OrderStatus.ACCEPTED]: {
      client: {
        title: 'Pedido Aceito',
        message: 'Um entregador aceitou seu pedido!',
      },
      driver: {
        title: 'Pedido Aceito',
        message: 'Você aceitou o pedido',
      },
    },
    [OrderStatus.EN_ROUTE_TO_PICKUP]: {
      client: {
        title: 'Entregador a Caminho',
        message: 'O entregador está indo buscar seu pedido',
      },
      driver: {
        title: 'Indo para Coleta',
        message: 'Navegue até o local de coleta',
      },
    },
    [OrderStatus.PICKED_UP]: {
      client: {
        title: 'Pedido Coletado',
        message: 'Seu pedido foi coletado e está a caminho!',
      },
      driver: {
        title: 'Pedido Coletado',
        message: 'Navegue até o destino de entrega',
      },
    },
    [OrderStatus.EN_ROUTE_TO_DELIVERY]: {
      client: {
        title: 'Entregador a Caminho',
        message: 'Seu pedido está chegando!',
      },
      driver: {
        title: 'Indo para Entrega',
        message: 'Navegue até o cliente',
      },
    },
    [OrderStatus.DELIVERED]: {
      client: {
        title: 'Pedido Entregue',
        message: 'Seu pedido foi entregue! Avalie a experiência.',
      },
      driver: {
        title: 'Entrega Completa',
        message: 'Pedido entregue com sucesso!',
      },
    },
    [OrderStatus.CANCELLED]: {
      client: {
        title: 'Pedido Cancelado',
        message: 'Seu pedido foi cancelado',
      },
      driver: {
        title: 'Pedido Cancelado',
        message: 'Este pedido foi cancelado',
      },
    },
    [OrderStatus.CANCELLED_NO_DRIVER]: {
      client: {
        title: 'Nenhum Entregador Disponível',
        message: 'Não encontramos um entregador. Tente novamente.',
      },
      driver: {
        title: 'Pedido Expirado',
        message: 'Este pedido expirou',
      },
    },
  };

  return contentMap[status][recipient];
}

/**
 * Retorna uma descrição amigável do status para exibição
 */
export function getStatusDisplayText(status: OrderStatus): string {
  const displayText: Record<OrderStatus, string> = {
    [OrderStatus.PENDING_ACCEPTANCE]: 'Aguardando Entregador',
    [OrderStatus.ACCEPTED]: 'Pedido Aceito',
    [OrderStatus.EN_ROUTE_TO_PICKUP]: 'Indo para Coleta',
    [OrderStatus.PICKED_UP]: 'Pedido Coletado',
    [OrderStatus.EN_ROUTE_TO_DELIVERY]: 'A Caminho',
    [OrderStatus.DELIVERED]: 'Entregue',
    [OrderStatus.CANCELLED]: 'Cancelado',
    [OrderStatus.CANCELLED_NO_DRIVER]: 'Cancelado - Sem Entregador',
  };

  return displayText[status];
}

/**
 * Retorna a cor do status para UI
 */
export function getStatusColor(status: OrderStatus): string {
  const colorMap: Record<OrderStatus, string> = {
    [OrderStatus.PENDING_ACCEPTANCE]: 'yellow',
    [OrderStatus.ACCEPTED]: 'blue',
    [OrderStatus.EN_ROUTE_TO_PICKUP]: 'blue',
    [OrderStatus.PICKED_UP]: 'purple',
    [OrderStatus.EN_ROUTE_TO_DELIVERY]: 'purple',
    [OrderStatus.DELIVERED]: 'green',
    [OrderStatus.CANCELLED]: 'red',
    [OrderStatus.CANCELLED_NO_DRIVER]: 'red',
  };

  return colorMap[status];
}
