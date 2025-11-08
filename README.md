# 🚀 SwiftRoute Logistics - Plataforma de Entrega para Testes Avançados de QA

## 📋 Visão Geral

**SwiftRoute Logistics** é uma plataforma completa de entrega sob demanda, especialmente arquitetada para **desafiar engenheiros de QA** a desenvolver estratégias avançadas de automação de testes.

A aplicação foi projetada para expor cenários complexos que envolvem:
- ✅ Geolocalização mockada e simulável
- ✅ Máquina de estados rigorosa com validação de transições
- ✅ Cálculos dinâmicos (preço e ETA)
- ✅ Eventos baseados em tempo e timeouts
- ✅ Interações assíncronas entre múltiplos atores (Cliente e Entregador)

---

## 🏗️ Stack Tecnológica

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript
- **Styling**: Tailwind CSS
- **Mapas**: Leaflet (react-leaflet) - Sem necessidade de chave de API
- **Estado Global**: Zustand
- **Backend Simulado**: Next.js Route Handlers (API REST)

---

## 🚀 Instalação e Execução

### 1. Instalar Dependências

```bash
npm install
```

### 2. Rodar o Servidor de Desenvolvimento

```bash
npm run dev
```

A aplicação estará disponível em: **http://localhost:3000**

### 3. Acessar as Interfaces

- **Interface do Cliente**: http://localhost:3000
- **Interface do Entregador**: http://localhost:3000/driver

---

## 🧪 MODO DE TESTE - A Chave para Automação

### Como Ativar o Modo de Teste

Adicione `?test_mode=true` à URL:

```
http://localhost:3000?test_mode=true
http://localhost:3000/driver?test_mode=true
http://localhost:3000/track/order-123?test_mode=true
```

### O que o Modo de Teste Fornece

Quando ativado, um **Painel de Controle de Geolocalização** aparece no canto inferior direito (identificado por `data-testid="geo-mock-panel"`).

---

## 🎮 Painel de Controle de Geolocalização (Geo Mock Panel)

### Funcionalidades Principais

#### 1. **Controle Manual de Coordenadas**

- **Cliente Location**: Define a latitude e longitude do cliente
  - `data-testid="client-latitude-input"`
  - `data-testid="client-longitude-input"`
  - `data-testid="update-client-location-button"`

- **Entregador Location**: Define a latitude e longitude do entregador
  - `data-testid="driver-latitude-input"`
  - `data-testid="driver-longitude-input"`
  - `data-testid="update-driver-location-button"`

#### 2. **Simulação de Movimento**

- **Botão "Simulate Movement"**: Simula o movimento do entregador em direção ao destino
  - `data-testid="toggle-driver-movement-button"`
  - Atualiza a posição a cada 2 segundos
  - Permite testar o rastreamento em tempo real sem esperar por movimentos reais

#### 3. **Controle de Fatores Dinâmicos**

- **Demand Factor** (0.5x - 5.0x): Simula surge pricing
  - `data-testid="demand-factor-slider"`
  - Afeta o preço final da entrega

- **Traffic Factor** (0.5x - 3.0x): Simula condições de trânsito
  - `data-testid="traffic-factor-slider"`
  - Afeta o tempo estimado de chegada (ETA)

#### 4. **Presets de Localização**

Botões rápidos para definir localizações em grandes cidades:
- São Paulo
- Rio de Janeiro
- Belo Horizonte

---

## 🔄 Máquina de Estados do Pedido

### Estados Possíveis

```
PENDING_ACCEPTANCE → Aguardando um entregador aceitar
ACCEPTED → Entregador aceitou o pedido
EN_ROUTE_TO_PICKUP → Indo buscar o pedido
PICKED_UP → Pedido coletado
EN_ROUTE_TO_DELIVERY → A caminho da entrega
DELIVERED → Entregue ✅
CANCELLED → Cancelado
CANCELLED_NO_DRIVER → Cancelado por falta de entregador
```

### Transições Válidas

| Estado Atual | Estados Permitidos |
|--------------|-------------------|
| PENDING_ACCEPTANCE | ACCEPTED, CANCELLED, CANCELLED_NO_DRIVER |
| ACCEPTED | EN_ROUTE_TO_PICKUP, CANCELLED |
| EN_ROUTE_TO_PICKUP | PICKED_UP, CANCELLED |
| PICKED_UP | EN_ROUTE_TO_DELIVERY, CANCELLED |
| EN_ROUTE_TO_DELIVERY | DELIVERED, CANCELLED |
| DELIVERED | (final) |
| CANCELLED | (final) |

### ⚠️ Validação Crítica

**A API rejeita transições inválidas com erro 409 (Conflict)**

Exemplo: Tentar ir de `PENDING_ACCEPTANCE` para `DELIVERED` resultará em erro.

---

## 🎯 Cenários de Teste para Automação

### 1. **Teste de Fluxo Completo (Cliente → Entregador)**

```gherkin
Cenário: Cliente cria pedido e entregador aceita e entrega
  Dado que estou no modo de teste (?test_mode=true)
  E defini coordenadas específicas no geo-mock-panel
  Quando o cliente cria um pedido
  E o entregador aceita o pedido
  E o entregador marca "Coletado"
  E o entregador marca "Entregue"
  Então o pedido deve estar no estado DELIVERED
  E o cliente deve ver a mensagem de sucesso
```

**Data Test IDs importantes:**
- `confirm-order-button` - Cliente confirma pedido
- `accept-order-{orderId}` - Entregador aceita pedido
- `mark-picked-up-button` - Marca como coletado
- `mark-delivered-button` - Marca como entregue
- `order-status-stepper` - Visualização do estado

### 2. **Teste de Transições Inválidas**

```gherkin
Cenário: Tentar pular estados na máquina de estados
  Dado um pedido em estado ACCEPTED
  Quando tento transicionar diretamente para DELIVERED via API
  Então a API deve retornar erro 409
  E a mensagem deve indicar "Invalid state transition"
```

**Endpoint de Teste:**
```bash
PUT /api/orders/{orderId}
Body: {
  "newStatus": "DELIVERED",
  "triggeredBy": "driver"
}
```

### 3. **Teste de Cálculos Dinâmicos**

```gherkin
Cenário: Validar cálculo de surge pricing
  Dado que estou no modo de teste
  E defini demand factor = 2.0 no geo-mock-panel
  Quando o cliente solicita uma estimativa de preço
  Então o preço deve ser 2x o valor normal
  E o data-testid="price-estimate" deve refletir isso
```

**Data Test IDs:**
- `price-estimate` - Preço estimado
- `eta-estimate` - Tempo estimado
- `demand-factor-slider` - Controle de demanda
- `traffic-factor-slider` - Controle de trânsito

### 4. **Teste de Rastreamento em Tempo Real**

```gherkin
Cenário: Simular movimento do entregador
  Dado que tenho um pedido ativo
  E estou na página de rastreamento
  Quando ativo "Simulate Movement" no geo-mock-panel
  Então a posição do entregador deve atualizar a cada 2 segundos
  E o mapa deve mostrar o entregador se movendo
  E o ETA deve ser recalculado dinamicamente
```

**Data Test IDs:**
- `toggle-driver-movement-button` - Liga/desliga movimento
- `live-map` - Componente do mapa

### 5. **Teste Multi-Ator (Orquestração)**

```gherkin
Cenário: Validar notificações entre cliente e entregador
  Dado que tenho duas janelas abertas:
    | Janela 1: Cliente na página de rastreamento |
    | Janela 2: Entregador na entrega ativa       |
  Quando o entregador clica em "Marcar como Coletado"
  Então a Janela 1 deve atualizar o status para PICKED_UP
  E o stepper do cliente deve avançar
  E o polling deve detectar a mudança em ~3 segundos
```

---

## 📊 Data Test IDs Completos

### Cliente Interface

| Elemento | Data Test ID |
|----------|--------------|
| Botão confirmar pedido | `confirm-order-button` |
| Preço estimado | `price-estimate` |
| ETA estimado | `eta-estimate` |
| Stepper de status | `order-status-stepper` |
| Step individual | `status-step-{STATUS}` |
| Indicador de step | `step-indicator-{STATUS}` |
| Mapa | `live-map` |

### Entregador Interface

| Elemento | Data Test ID |
|----------|--------------|
| Card de pedido | `order-card-{orderId}` |
| Botão aceitar | `accept-order-{orderId}` |
| Botão indo para coleta | `mark-en-route-pickup-button` |
| Botão coletado | `mark-picked-up-button` |
| Botão indo para entrega | `mark-en-route-delivery-button` |
| Botão entregue | `mark-delivered-button` |

### Geo Mock Panel

| Elemento | Data Test ID |
|----------|--------------|
| Painel principal | `geo-mock-panel` |
| Input latitude cliente | `client-latitude-input` |
| Input longitude cliente | `client-longitude-input` |
| Botão atualizar cliente | `update-client-location-button` |
| Input latitude entregador | `driver-latitude-input` |
| Input longitude entregador | `driver-longitude-input` |
| Botão atualizar entregador | `update-driver-location-button` |
| Botão simular movimento | `toggle-driver-movement-button` |
| Slider de demanda | `demand-factor-slider` |
| Slider de trânsito | `traffic-factor-slider` |

---

## 🔌 API REST (Backend Simulado)

### Endpoints Disponíveis

#### 1. Criar Pedido
```http
POST /api/orders
Content-Type: application/json

{
  "customerId": "customer-1",
  "pickupLocation": { "latitude": -23.5505, "longitude": -46.6333 },
  "deliveryLocation": { "latitude": -23.5489, "longitude": -46.6388 },
  "pickupAddress": {...},
  "deliveryAddress": {...},
  "items": [...],
  "testMode": {
    "enabled": true,
    "demandFactor": 1.5,
    "trafficFactor": 1.2
  }
}
```

#### 2. Buscar Pedido
```http
GET /api/orders/{orderId}
```

#### 3. Listar Pedidos por Status
```http
GET /api/orders?status=PENDING_ACCEPTANCE
```

#### 4. Atualizar Status do Pedido
```http
PUT /api/orders/{orderId}
Content-Type: application/json

{
  "newStatus": "ACCEPTED",
  "driverId": "driver-1",
  "triggeredBy": "driver",
  "notes": "Pedido aceito"
}
```

**Resposta de Erro (Transição Inválida):**
```json
{
  "success": false,
  "message": "Invalid state transition from PENDING_ACCEPTANCE to DELIVERED",
  "currentStatus": "PENDING_ACCEPTANCE",
  "attemptedStatus": "DELIVERED"
}
```
Status Code: `409 Conflict`

#### 5. Cancelar Pedido
```http
DELETE /api/orders/{orderId}
```

---

## 🧩 Estrutura de Arquivos (Para Referência)

```
swift-route/
├── app/
│   ├── (client)/              # Interface do Cliente
│   │   ├── page.tsx           # Criar pedido
│   │   └── track/[orderId]/   # Rastrear pedido
│   ├── (driver)/              # Interface do Entregador
│   │   ├── page.tsx           # Pedidos disponíveis
│   │   └── active-delivery/   # Entrega ativa
│   └── api/orders/            # API REST simulada
├── components/
│   ├── map/LiveMap.tsx        # Mapa interativo
│   ├── shared/OrderStatusStepper.tsx
│   └── test/GeoMockPanel.tsx  # Painel de teste
├── lib/
│   ├── types.ts               # Tipos TypeScript
│   ├── state-machine.ts       # Lógica da máquina de estados
│   ├── pricing.ts             # Cálculos de preço e ETA
│   └── storage.ts             # Armazenamento em memória
├── hooks/
│   └── useOrderPolling.ts     # Polling de atualizações
└── store/
    └── orderStore.ts          # Zustand store
```

---

## 💡 Dicas para Engenheiros de QA

### 1. **Coordenadas de Teste Úteis**

```javascript
// São Paulo - Av. Paulista
{ latitude: -23.5505, longitude: -46.6333 }

// Rio de Janeiro - Copacabana
{ latitude: -22.9707, longitude: -43.1824 }

// Distância curta para testes rápidos
Cliente:    { latitude: -23.5505, longitude: -46.6333 }
Entregador: { latitude: -23.5515, longitude: -46.6343 }
```

### 2. **Simulação de Tempo Acelerado**

Para testes que envolvem timeouts, você pode:
- Modificar `intervalMs` no hook `useOrderPolling`
- Usar o `timeMultiplier` no testMode (futuro)

### 3. **Testes de Regressão**

Os cálculos em `lib/pricing.ts` são determinísticos:

```typescript
// Sempre retorna o mesmo resultado para mesmos inputs
calculatePrice(10, 1.0) // Sempre R$ 30.00
calculateETA(10, 1.0)   // Sempre 20 minutos
```

### 4. **Interceptação de Requests**

Para validar chamadas de API:

```javascript
// Exemplo com Cypress
cy.intercept('PUT', '/api/orders/*', (req) => {
  expect(req.body.newStatus).to.equal('ACCEPTED');
}).as('updateOrder');
```

### 5. **Testes E2E Multiusuário**

Use Playwright ou Cypress para abrir múltiplas janelas:

```javascript
// Playwright
const clientPage = await context.newPage();
const driverPage = await context.newPage();

await clientPage.goto('http://localhost:3000?test_mode=true');
await driverPage.goto('http://localhost:3000/driver?test_mode=true');
```

---

## 🐛 Debugging e Troubleshooting

### Problema: Mapa não carrega

**Solução**: Leaflet requer importação dinâmica no Next.js

```typescript
const LiveMap = dynamic(() => import('@/components/map/LiveMap'), {
  ssr: false
});
```

### Problema: Estado não atualiza

**Solução**: Verifique se o polling está ativo:
- O hook `useOrderPolling` atualiza a cada 3 segundos
- Console do navegador deve mostrar requests periódicas

### Problema: Transição de estado rejeitada

**Solução**: Valide a ordem correta dos estados:
```
✅ ACCEPTED → EN_ROUTE_TO_PICKUP
❌ ACCEPTED → DELIVERED
```

---

## 🚀 Próximos Passos para QA

1. **Automatizar o Fluxo Completo**
   - Script que cria pedido, aceita e entrega automaticamente

2. **Testes de Performance**
   - Criar múltiplos pedidos simultaneamente
   - Validar que o sistema mantém consistência

3. **Testes de Integração Visual**
   - Validar que o mapa atualiza corretamente
   - Screenshot testing do stepper em cada estado

4. **Testes de API Isolados**
   - Validar todos os endpoints independentemente da UI

5. **Testes de Acessibilidade**
   - Validar navegação por teclado
   - Verificar atributos ARIA

---

## 📝 Licença

Projeto desenvolvido para fins educacionais e demonstração de testabilidade avançada.

---

## 🤝 Contribuindo

Este projeto é um desafio para QA. Sinta-se livre para:
- Adicionar novos cenários de teste
- Melhorar os data-testids
- Criar fixtures de teste
- Documentar edge cases encontrados

---

**Desenvolvido com ❤️ para desafiar Engenheiros de QA a criar testes incríveis!**

🧪 **Happy Testing!**
