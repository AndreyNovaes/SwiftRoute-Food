/**
 * Pricing and ETA Calculation Logic
 * IMPORTANT FOR QA: Dynamic calculations that should be tested for regression
 */

import { GeoCoordinates, PricingFactors, ETACalculation } from './types';

// ==================== CONSTANTS ====================

const BASE_PRICE = 5.0; // Preço base em reais
const PRICE_PER_KM = 2.5; // Preço por quilômetro
const AVERAGE_SPEED_KM_H = 30; // Velocidade média em km/h

// ==================== GEOLOCATION UTILITIES ====================

/**
 * Calcula a distância entre duas coordenadas usando a fórmula de Haversine
 * Retorna a distância em quilômetros
 *
 * CRITICAL FOR TESTING: Esta função é determinística e deve retornar
 * sempre o mesmo resultado para as mesmas entradas
 */
export function calculateDistance(
  from: GeoCoordinates,
  to: GeoCoordinates
): number {
  const R = 6371; // Raio da Terra em km

  const dLat = toRad(to.latitude - from.latitude);
  const dLon = toRad(to.longitude - from.longitude);

  const lat1 = toRad(from.latitude);
  const lat2 = toRad(to.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const distance = R * c;

  return Math.round(distance * 100) / 100; // Arredonda para 2 casas decimais
}

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

// ==================== PRICING CALCULATIONS ====================

/**
 * Calcula o preço dinâmico baseado na distância e fator de demanda
 *
 * @param distanceInKm - Distância em quilômetros
 * @param demandFactor - Fator de demanda (1.0 = normal, > 1.0 = surge pricing)
 *
 * Formula: (BASE_PRICE + (distanceInKm * PRICE_PER_KM)) * demandFactor
 *
 * TESTING SCENARIOS:
 * - Normal demand (demandFactor = 1.0)
 * - High demand (demandFactor = 1.5, 2.0, 3.0)
 * - Edge cases (distance = 0, distance = 100+)
 */
export function calculatePrice(
  distanceInKm: number,
  demandFactor: number = 1.0
): PricingFactors {
  // Valida inputs
  if (distanceInKm < 0) {
    throw new Error('Distance cannot be negative');
  }

  if (demandFactor < 0.5 || demandFactor > 5.0) {
    throw new Error('Demand factor must be between 0.5 and 5.0');
  }

  const basePrice = BASE_PRICE;
  const distancePrice = distanceInKm * PRICE_PER_KM;
  const subtotal = basePrice + distancePrice;
  const finalPrice = subtotal * demandFactor;

  return {
    basePrice,
    distanceInKm,
    demandFactor,
    finalPrice: Math.round(finalPrice * 100) / 100, // Arredonda para 2 casas decimais
  };
}

/**
 * Calcula o preço entre duas localizações
 */
export function calculatePriceForRoute(
  from: GeoCoordinates,
  to: GeoCoordinates,
  demandFactor: number = 1.0
): PricingFactors {
  const distance = calculateDistance(from, to);
  return calculatePrice(distance, demandFactor);
}

// ==================== ETA CALCULATIONS ====================

/**
 * Calcula o tempo estimado de chegada (ETA) em minutos
 *
 * @param distanceInKm - Distância restante em quilômetros
 * @param trafficFactor - Fator de trânsito (1.0 = normal, > 1.0 = tráfego lento)
 *
 * Formula: (distanceInKm / AVERAGE_SPEED_KM_H) * 60 * trafficFactor
 *
 * TESTING SCENARIOS:
 * - Normal traffic (trafficFactor = 1.0)
 * - Heavy traffic (trafficFactor = 1.5, 2.0)
 * - Light traffic (trafficFactor = 0.8)
 * - Edge cases (distance = 0, very long distances)
 */
export function calculateETA(
  distanceInKm: number,
  trafficFactor: number = 1.0
): ETACalculation {
  // Valida inputs
  if (distanceInKm < 0) {
    throw new Error('Distance cannot be negative');
  }

  if (trafficFactor < 0.5 || trafficFactor > 3.0) {
    throw new Error('Traffic factor must be between 0.5 and 3.0');
  }

  // Calcula tempo base em horas e converte para minutos
  const baseTimeHours = distanceInKm / AVERAGE_SPEED_KM_H;
  const baseTimeMinutes = baseTimeHours * 60;

  // Aplica fator de trânsito
  const estimatedMinutes = Math.ceil(baseTimeMinutes * trafficFactor);

  return {
    estimatedMinutes,
    trafficFactor,
    distanceRemaining: distanceInKm,
    calculatedAt: new Date().toISOString(),
  };
}

/**
 * Calcula o ETA entre duas localizações
 */
export function calculateETAForRoute(
  from: GeoCoordinates,
  to: GeoCoordinates,
  trafficFactor: number = 1.0
): ETACalculation {
  const distance = calculateDistance(from, to);
  return calculateETA(distance, trafficFactor);
}

/**
 * Recalcula o ETA baseado na posição atual do entregador
 * IMPORTANTE PARA TESTE: Deve ser chamado periodicamente para atualizar o ETA
 */
export function recalculateETAFromCurrentPosition(
  driverLocation: GeoCoordinates,
  destinationLocation: GeoCoordinates,
  trafficFactor: number = 1.0
): ETACalculation {
  return calculateETAForRoute(driverLocation, destinationLocation, trafficFactor);
}

// ==================== SIMULATION UTILITIES ====================

/**
 * Simula o movimento do entregador ao longo de uma rota
 * Retorna a nova posição após 'stepDurationSeconds' segundos
 *
 * CRITICAL FOR QA: Permite simular movimento em tempo acelerado para testes
 *
 * @param currentPosition - Posição atual do entregador
 * @param destination - Destino final
 * @param stepDurationSeconds - Duração do passo em segundos
 * @param speedKmH - Velocidade em km/h (default: AVERAGE_SPEED_KM_H)
 */
export function simulateMovement(
  currentPosition: GeoCoordinates,
  destination: GeoCoordinates,
  stepDurationSeconds: number,
  speedKmH: number = AVERAGE_SPEED_KM_H
): GeoCoordinates {
  // Calcula distância total
  const totalDistance = calculateDistance(currentPosition, destination);

  // Se já chegou, retorna o destino
  if (totalDistance < 0.01) {
    // Menos de 10 metros
    return destination;
  }

  // Calcula distância percorrida neste step
  const distancePerStep = (speedKmH / 3600) * stepDurationSeconds; // km

  // Se o step cobrir a distância total, retorna o destino
  if (distancePerStep >= totalDistance) {
    return destination;
  }

  // Calcula fração do movimento
  const fraction = distancePerStep / totalDistance;

  // Interpola linearmente entre posição atual e destino
  const newPosition: GeoCoordinates = {
    latitude:
      currentPosition.latitude +
      (destination.latitude - currentPosition.latitude) * fraction,
    longitude:
      currentPosition.longitude +
      (destination.longitude - currentPosition.longitude) * fraction,
  };

  return newPosition;
}

/**
 * Gera uma série de pontos ao longo de uma rota
 * Útil para simular uma trajetória completa
 */
export function generateRoutePoints(
  start: GeoCoordinates,
  end: GeoCoordinates,
  numberOfPoints: number
): GeoCoordinates[] {
  const points: GeoCoordinates[] = [start];

  for (let i = 1; i < numberOfPoints - 1; i++) {
    const fraction = i / (numberOfPoints - 1);
    const point: GeoCoordinates = {
      latitude: start.latitude + (end.latitude - start.latitude) * fraction,
      longitude: start.longitude + (end.longitude - start.longitude) * fraction,
    };
    points.push(point);
  }

  points.push(end);
  return points;
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Formata o preço para exibição
 */
export function formatPrice(price: number): string {
  return `R$ ${price.toFixed(2).replace('.', ',')}`;
}

/**
 * Formata o ETA para exibição
 */
export function formatETA(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (remainingMinutes === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${remainingMinutes}min`;
}

/**
 * Formata a distância para exibição
 */
export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)}m`;
  }

  return `${km.toFixed(1)}km`;
}
