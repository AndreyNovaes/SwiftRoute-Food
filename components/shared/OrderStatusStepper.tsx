'use client';

/**
 * OrderStatusStepper - Visual stepper showing order status progression
 * IMPORTANT FOR TESTING: Clear visual indication of current state
 */

import { OrderStatus } from '@/lib/types';
import { getStatusDisplayText, getStatusColor } from '@/lib/state-machine';

interface OrderStatusStepperProps {
  currentStatus: OrderStatus;
  className?: string;
}

/**
 * Define os passos do stepper (exclui estados de cancelamento)
 */
const STEPS: OrderStatus[] = [
  OrderStatus.PENDING_ACCEPTANCE,
  OrderStatus.ACCEPTED,
  OrderStatus.EN_ROUTE_TO_PICKUP,
  OrderStatus.PICKED_UP,
  OrderStatus.EN_ROUTE_TO_DELIVERY,
  OrderStatus.DELIVERED,
];

/**
 * Retorna o índice do passo atual
 */
function getCurrentStepIndex(status: OrderStatus): number {
  const index = STEPS.indexOf(status);
  return index === -1 ? 0 : index;
}

/**
 * Verifica se um passo está completo
 */
function isStepComplete(stepStatus: OrderStatus, currentStatus: OrderStatus): boolean {
  const stepIndex = STEPS.indexOf(stepStatus);
  const currentIndex = getCurrentStepIndex(currentStatus);
  return currentIndex > stepIndex;
}

/**
 * Verifica se um passo é o atual
 */
function isStepCurrent(stepStatus: OrderStatus, currentStatus: OrderStatus): boolean {
  return stepStatus === currentStatus;
}

export default function OrderStatusStepper({
  currentStatus,
  className = '',
}: OrderStatusStepperProps) {
  // Se o pedido foi cancelado, mostra uma mensagem especial
  if (
    currentStatus === OrderStatus.CANCELLED ||
    currentStatus === OrderStatus.CANCELLED_NO_DRIVER
  ) {
    return (
      <div
        className={`bg-red-50 border-2 border-red-300 rounded-lg p-6 ${className}`}
        data-testid="order-status-stepper"
      >
        <div className="text-center">
          <div className="text-4xl mb-2">❌</div>
          <h3 className="text-xl font-bold text-red-700">Pedido Cancelado</h3>
          <p className="text-red-600 mt-2">
            {currentStatus === OrderStatus.CANCELLED_NO_DRIVER
              ? 'Nenhum entregador disponível'
              : 'O pedido foi cancelado'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`bg-white rounded-lg p-6 ${className}`}
      data-testid="order-status-stepper"
    >
      <div className="relative">
        {/* Progress Line */}
        <div className="absolute top-5 left-0 w-full h-1 bg-gray-200">
          <div
            className="h-full bg-primary-500 transition-all duration-500"
            style={{
              width: `${(getCurrentStepIndex(currentStatus) / (STEPS.length - 1)) * 100}%`,
            }}
          />
        </div>

        {/* Steps */}
        <div className="relative flex justify-between">
          {STEPS.map((step, index) => {
            const isComplete = isStepComplete(step, currentStatus);
            const isCurrent = isStepCurrent(step, currentStatus);
            const color = getStatusColor(step);

            return (
              <div
                key={step}
                className="flex flex-col items-center"
                style={{ flex: 1 }}
                data-testid={`status-step-${step}`}
              >
                {/* Circle */}
                <div
                  className={`
                    w-10 h-10 rounded-full flex items-center justify-center
                    border-2 z-10 transition-all duration-300
                    ${
                      isComplete
                        ? 'bg-green-500 border-green-500'
                        : isCurrent
                        ? `bg-${color}-500 border-${color}-500 ring-4 ring-${color}-200`
                        : 'bg-white border-gray-300'
                    }
                  `}
                  data-testid={`step-indicator-${step}`}
                  data-status={isCurrent ? 'current' : isComplete ? 'complete' : 'pending'}
                >
                  {isComplete ? (
                    <span className="text-white text-lg">✓</span>
                  ) : isCurrent ? (
                    <span className="text-white text-lg">{getStepIcon(step)}</span>
                  ) : (
                    <span className="text-gray-400 text-sm">{index + 1}</span>
                  )}
                </div>

                {/* Label */}
                <div className="mt-2 text-center max-w-[120px]">
                  <p
                    className={`text-xs font-medium ${
                      isCurrent
                        ? 'text-gray-900 font-bold'
                        : isComplete
                        ? 'text-green-600'
                        : 'text-gray-500'
                    }`}
                  >
                    {getStatusDisplayText(step)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Current Status Highlight */}
      <div className="mt-6 p-4 bg-primary-50 rounded-lg border border-primary-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">Status Atual:</p>
            <p className="text-lg font-bold text-primary-700">
              {getStatusDisplayText(currentStatus)}
            </p>
          </div>
          <div className="text-3xl">{getStepIcon(currentStatus)}</div>
        </div>
      </div>
    </div>
  );
}

/**
 * Retorna um emoji apropriado para cada status
 */
function getStepIcon(status: OrderStatus): string {
  const icons: Record<OrderStatus, string> = {
    [OrderStatus.PENDING_ACCEPTANCE]: '🔍',
    [OrderStatus.ACCEPTED]: '✅',
    [OrderStatus.EN_ROUTE_TO_PICKUP]: '🚗',
    [OrderStatus.PICKED_UP]: '📦',
    [OrderStatus.EN_ROUTE_TO_DELIVERY]: '🏍️',
    [OrderStatus.DELIVERED]: '🎉',
    [OrderStatus.CANCELLED]: '❌',
    [OrderStatus.CANCELLED_NO_DRIVER]: '❌',
  };

  return icons[status];
}
