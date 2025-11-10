# 🚀 Complete Azure Deployment Explanation

## 📋 Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Application Components](#application-components)
3. [Docker Image Build Process](#docker-image-build-process)
4. [Azure Services Used](#azure-services-used)
5. [Deployment Flow Step-by-Step](#deployment-flow-step-by-step)
6. [Environment Variables & Secrets](#environment-variables--secrets)
7. [Network Architecture](#network-architecture)
8. [Monitoring & Observability](#monitoring--observability)

---

## 🏗️ Architecture Overview

### What We Built
A **microservices-based train booking system** (like IRCTC) with:
- **9 Backend Services** (Node.js/Express)
- **2 Frontend Apps** (React + Vite)
- **External Dependencies** (MongoDB Atlas, RabbitMQ, Stripe)

### High-Level Architecture
```
┌─────────────────────────────────────────────────────────────┐
│                         USERS                                │
│                (Buyers & Service Providers)                  │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│              AZURE CONTAINER APPS (Frontend)                 │
│  ┌──────────────────┐          ┌──────────────────┐        │
│  │   Web-Buyer      │          │  Web-Provider    │        │
│  │  (React + Nginx) │          │  (React + Nginx) │        │
│  │   Static Site    │          │   Static Site    │        │
│  └──────────────────┘          └──────────────────┘        │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│              AZURE CONTAINER APPS (Backend)                  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                   API Gateway                        │  │
│  │            (Single Entry Point)                      │  │
│  └──────────────────┬───────────────────────────────────┘  │
│                     │                                        │
│     ┌───────────────┼────────────────┬──────────┐          │
│     ▼               ▼                ▼          ▼          │
│  ┌─────┐  ┌──────────┐  ┌─────────┐  ┌────────┐          │
│  │Auth │  │  User    │  │Provider │  │ Search │          │
│  └─────┘  └──────────┘  └─────────┘  └────────┘          │
│     ▼               ▼                ▼          ▼          │
│  ┌─────┐  ┌──────────┐  ┌─────────┐  ┌────────┐          │
│  │Book │  │ Payment  │  │ Pricing │  │ Agent  │          │
│  └─────┘  └──────────┘  └─────────┘  └────────┘          │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│                  EXTERNAL SERVICES                           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │  MongoDB    │  │  RabbitMQ   │  │   Stripe    │        │
│  │   Atlas     │  │  CloudAMQP  │  │   Payment   │        │
│  └─────────────┘  └─────────────┘  └─────────────┘        │
└─────────────────────────────────────────────────────────────┘
```

---

## 📦 Application Components

### 1. Backend Services (Node.js Microservices)

| Service | Port | Purpose | Type |
|---------|------|---------|------|
| **API Gateway** | 5050 | Single entry point, routes requests | External |
| **Auth** | 5001 | User authentication, JWT tokens | Internal |
| **User** | 5008 | User profile management | Internal |
| **Provider** | 5004 | Service provider management | Internal |
| **Search** | 5003 | Train search functionality | Internal |
| **Booking** | 5006 | Booking creation & management | Internal |
| **Pricing** | 5010 | Dynamic pricing calculations | Internal |
| **Payment** | 5007 | Stripe integration | External* |
| **Agent** | 5020 | AI assistant (Gemini) | Internal |

**Note**: Payment service is external because Stripe webhooks need to reach it from the internet.

### 2. Frontend Applications (React SPA)

| App | Port | Purpose | Build Type |
|-----|------|---------|------------|
| **Web-Buyer** | 80 | Customer-facing UI | Static (Nginx) |
| **Web-Provider** | 80 | Service provider UI | Static (Nginx) |

---

## 🐳 Docker Image Build Process

### Backend Services (Node.js Pattern)

#### Example: Payment Service Dockerfile
```dockerfile
FROM node:20-alpine          # ← Lightweight base image (~40MB)

WORKDIR /usr/src/app         # ← Set working directory

COPY package*.json ./        # ← Copy dependency files first (layer caching)

RUN npm ci --only=production # ← Install production dependencies only

COPY . .                     # ← Copy application code

EXPOSE 5007                  # ← Declare port (documentation)

CMD ["node", "index.js"]     # ← Start the application
```

**Why this pattern?**
- **Layer caching**: If code changes but dependencies don't, Docker reuses the npm install layer
- **Production only**: No dev dependencies = smaller image
- **Alpine Linux**: Minimal base image for security & size

### Frontend Applications (Multi-Stage Build)

#### Example: Web-Buyer Dockerfile
```dockerfile
# ============ STAGE 1: BUILD ============
FROM node:20-alpine AS build

WORKDIR /app

# Accept build-time arguments (injected during build)
ARG VITE_API_GATEWAY_URL
ARG VITE_STRIPE_PUBLISHABLE_KEY

# Convert to environment variables for Vite
ENV VITE_API_GATEWAY_URL=$VITE_API_GATEWAY_URL
ENV VITE_STRIPE_PUBLISHABLE_KEY=$VITE_STRIPE_PUBLISHABLE_KEY

# Install dependencies
COPY package*.json ./
RUN npm install

# Build the React app (Vite bundles everything)
COPY . .
RUN npm run build
# ↑ Creates /app/dist with index.html, JS, CSS, assets

# ============ STAGE 2: SERVE ============
FROM nginx:stable-alpine

# Custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy built files from stage 1
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

**Why multi-stage build?**
- **Stage 1**: Uses Node.js to build React app (npm, webpack, etc.)
- **Stage 2**: Uses Nginx to serve static files
- **Result**: Final image is ~25MB (Nginx + static files) instead of ~400MB (Node + npm + build tools)

**How environment variables work in frontend:**
1. Build arguments injected: `--build-arg VITE_API_GATEWAY_URL=https://...`
2. Vite reads `import.meta.env.VITE_API_GATEWAY_URL` during build
3. Values get **hardcoded** into the JavaScript bundle
4. Result: No runtime environment variables needed!

---

## ☁️ Azure Services Used

### 1. **Azure Container Registry (ACR)**
**What**: Private Docker registry (like Docker Hub but private)  
**Why**: Store all our Docker images securely  
**Name**: `cs455mernmicro.azurecr.io`

**What's stored:**
```
cs455mernmicro.azurecr.io/auth:v1
cs455mernmicro.azurecr.io/user:v1
cs455mernmicro.azurecr.io/provider:v1
cs455mernmicro.azurecr.io/search:v1
cs455mernmicro.azurecr.io/booking:v1
cs455mernmicro.azurecr.io/pricing:v1
cs455mernmicro.azurecr.io/payment:debug
cs455mernmicro.azurecr.io/agent:v1
cs455mernmicro.azurecr.io/api-gateway:v1
cs455mernmicro.azurecr.io/web-buyer:v3
cs455mernmicro.azurecr.io/web-provider:v1
```

### 2. **Azure Container Apps**
**What**: Serverless container hosting (like AWS ECS/Fargate)  
**Why**: Run Docker containers without managing servers  
**Features we use:**
- Auto-scaling (0-3 replicas per service)
- Built-in load balancing
- HTTPS certificates (automatic)
- Internal & external networking
- Health probes
- Environment variables injection

**Configuration:**
```yaml
Backend Services:
  CPU: 0.25 vCPU (quarter of a core)
  Memory: 0.5 GB RAM
  Replicas: 1 (min) → 3 (max)
  Cost: ~$1.50/month per service

Frontend Services:
  CPU: 0.5 vCPU (half core)
  Memory: 1 GB RAM
  Replicas: 1 (min) → 3 (max)
  Cost: ~$3/month per app
```

### 3. **Container Apps Environment**
**What**: Shared network & infrastructure for all containers  
**Name**: `mern-micro-env`  
**Features:**
- Virtual network (internal communication)
- Shared logging & monitoring
- DNS resolution between services

### 4. **Application Insights**
**What**: Application Performance Monitoring (APM)  
**Purpose**: Track requests, errors, performance  
**Connected to**: API Gateway (others can be added)

### 5. **Log Analytics Workspace**
**What**: Centralized logging (like ELK stack)  
**Name**: `mern-micro-logs`  
**Contains**: Container logs, metrics, events

---

## 🚀 Deployment Flow Step-by-Step

### Phase 1: Prerequisites Setup

#### Step 1.1: Install Azure CLI
```bash
# Already installed on your system
az --version
```

#### Step 1.2: Login to Azure
```bash
az login
# Opens browser → Login → Returns to terminal
```

#### Step 1.3: Create Resource Group
```bash
az group create \
  --name mern-micro-rg \
  --location centralindia
```
**What this does**: Creates a logical container for all resources in Central India region

---

### Phase 2: Container Registry Setup

#### Step 2.1: Create Azure Container Registry
```bash
az acr create \
  --resource-group mern-micro-rg \
  --name cs455mernmicro \
  --sku Basic \
  --admin-enabled true
```
**What this does**: Creates private Docker registry with admin access enabled

#### Step 2.2: Login to ACR
```bash
az acr login --name cs455mernmicro
```
**What this does**: Authenticates Docker CLI with ACR (stores credentials)

---

### Phase 3: Build & Push Docker Images

#### Step 3.1: Build Backend Service (Example: Payment)
```bash
# Navigate to service directory
cd services/payment

# Build Docker image
docker build -t cs455mernmicro.azurecr.io/payment:v1 .

# What happens during build:
# 1. Reads Dockerfile
# 2. Downloads node:20-alpine base image
# 3. Copies package.json
# 4. Runs npm ci (installs dependencies)
# 5. Copies source code
# 6. Creates final image (~150MB)

# Push to ACR
docker push cs455mernmicro.azurecr.io/payment:v1

# What happens during push:
# 1. Compresses image layers
# 2. Uploads to ACR over HTTPS
# 3. ACR stores in blob storage
```

#### Step 3.2: Build Frontend (Example: Web-Buyer)
```bash
cd apps/web-buyer

# Build with environment variables baked in
docker build \
  --build-arg VITE_API_GATEWAY_URL=https://api-gateway.victoriousstone-300173f5.centralindia.azurecontainerapps.io \
  --build-arg VITE_STRIPE_PUBLISHABLE_KEY=pk_test_51SDWjw2LBn0VNUy3OcH463aDM8LGKxFwht5zdLVzJWfP43AuVQV8qN5H4qncnoazw5x0RALOqUELLKoL7QY20JyH001ZbowROS \
  -t cs455mernmicro.azurecr.io/web-buyer:v3 .

# What happens during build:
# STAGE 1 (Build):
# 1. npm install (downloads React, Vite, etc.)
# 2. npm run build (Vite compiles React → static files)
#    - Reads import.meta.env.VITE_API_GATEWAY_URL
#    - Replaces with actual URL in JavaScript
#    - Minifies & bundles everything
#    - Outputs to /app/dist
# STAGE 2 (Package):
# 3. Copies Nginx config
# 4. Copies /app/dist to /usr/share/nginx/html
# 5. Final image: ~25MB (Nginx + static files)

docker push cs455mernmicro.azurecr.io/web-buyer:v3
```

**Repeat for all 11 services**

---

### Phase 4: Infrastructure Setup

#### Step 4.1: Create Container Apps Environment
```bash
az containerapp env create \
  --name mern-micro-env \
  --resource-group mern-micro-rg \
  --location centralindia
```
**What this does**: 
- Creates virtual network for containers
- Sets up load balancer
- Configures DNS
- Creates logging infrastructure

#### Step 4.2: Create Log Analytics Workspace
```bash
az monitor log-analytics workspace create \
  --resource-group mern-micro-rg \
  --workspace-name mern-micro-logs \
  --location centralindia
```

#### Step 4.3: Create Application Insights
```bash
az monitor app-insights component create \
  --app mern-micro-insights \
  --location centralindia \
  --resource-group mern-micro-rg \
  --workspace /subscriptions/.../mern-micro-logs
```

---

### Phase 5: Deploy Container Apps

#### Step 5.1: Deploy Internal Backend Service (Example: Auth)
```bash
az containerapp create \
  --name auth \
  --resource-group mern-micro-rg \
  --environment mern-micro-env \
  --image cs455mernmicro.azurecr.io/auth:v1 \
  --target-port 5001 \
  --ingress internal \
  --registry-server cs455mernmicro.azurecr.io \
  --registry-username cs455mernmicro \
  --registry-password <ACR_PASSWORD> \
  --cpu 0.25 \
  --memory 0.5Gi \
  --min-replicas 1 \
  --max-replicas 3 \
  --env-vars \
    PORT=5001 \
    NODE_ENV=production \
    MONGO_URI=mongodb+srv://... \
    ACCESS_TOKEN_SECRET=CltGelaQDaBwYauYn+k953Xci8zw1k78kAW+vPl6ioCRpEjHOhromc6fKXs75fF+ \
    REFRESH_TOKEN_SECRET=TZimlIFADYDvDKry6Y9NHZMFJnFQcA3C+aVmYbL1pXVI4jvOMdDcaJBB+mzRMeck \
    INTERNAL_API_SECRET=ycwXNI0ivm7KiXUZB5og31ruiU9O3A5E9EKA1MC8+2jfSBpj1+MUHnI7EibSGi1Y
```

**What this does:**
1. **Pulls image** from ACR using credentials
2. **Creates container** with specified resources
3. **Configures networking**:
   - Internal ingress = only accessible within environment
   - Gets internal URL: `auth.internal.victoriousstone-300173f5.centralindia.azurecontainerapps.io`
4. **Injects environment variables** at runtime
5. **Sets up auto-scaling**: Starts with 1 replica, scales to 3 based on CPU/memory
6. **Configures health probe**: Checks `/health` endpoint

#### Step 5.2: Deploy External Service (Example: API Gateway)
```bash
az containerapp create \
  --name api-gateway \
  --resource-group mern-micro-rg \
  --environment mern-micro-env \
  --image cs455mernmicro.azurecr.io/api-gateway:v1 \
  --target-port 5050 \
  --ingress external \  # ← EXTERNAL instead of internal
  --registry-server cs455mernmicro.azurecr.io \
  --cpu 0.5 \
  --memory 1Gi \
  --env-vars \
    PORT=5050 \
    AUTH_SERVICE_URL=http://auth.internal.victoriousstone-300173f5.centralindia.azurecontainerapps.io \
    USER_SERVICE_URL=http://user.internal.victoriousstone-300173f5.centralindia.azurecontainerapps.io \
    PROVIDER_SERVICE_URL=http://provider.internal.victoriousstone-300173f5.centralindia.azurecontainerapps.io \
    # ... all internal service URLs ...
```

**Difference from internal:**
- Gets public URL: `https://api-gateway.victoriousstone-300173f5.centralindia.azurecontainerapps.io`
- Accessible from internet
- Automatic HTTPS certificate
- Built-in DDoS protection

#### Step 5.3: Deploy Frontend (Example: Web-Buyer)
```bash
az containerapp create \
  --name web-buyer \
  --resource-group mern-micro-rg \
  --environment mern-micro-env \
  --image cs455mernmicro.azurecr.io/web-buyer:v3 \
  --target-port 80 \
  --ingress external \
  --registry-server cs455mernmicro.azurecr.io \
  --cpu 0.5 \
  --memory 1Gi
```

**Note**: No environment variables needed! API URL and Stripe key already baked into the JavaScript bundle during build.

**Repeat for all 11 services**

---

### Phase 6: Configuration & Verification

#### Step 6.1: Update Service URLs
After deployment, update backend services with actual URLs:

```bash
# Update booking service with payment URL
az containerapp update \
  --name booking \
  --resource-group mern-micro-rg \
  --set-env-vars \
    PAYMENT_SERVICE_URL=https://payment.victoriousstone-300173f5.centralindia.azurecontainerapps.io
```

#### Step 6.2: Configure Stripe Webhook
1. Go to Stripe Dashboard → Webhooks
2. Add endpoint: `https://payment.victoriousstone-300173f5.centralindia.azurecontainerapps.io/stripe-webhook`
3. Select events: `payment_intent.succeeded`, `payment_intent.payment_failed`, `payment_intent.canceled`
4. Copy webhook signing secret
5. Update payment service:
```bash
az containerapp update \
  --name payment \
  --set-env-vars \
    STRIPE_WEBHOOK_SECRET=whsec_4WQRGM36r1pusWYWdYP8MeUb4c2ObnNo
```

#### Step 6.3: Test the Application
```bash
# Frontend URLs
echo "Buyer App: https://web-buyer.victoriousstone-300173f5.centralindia.azurecontainerapps.io"
echo "Provider App: https://web-provider.victoriousstone-300173f5.centralindia.azurecontainerapps.io"

# API Gateway
echo "API: https://api-gateway.victoriousstone-300173f5.centralindia.azurecontainerapps.io"
```

---

## 🔐 Environment Variables & Secrets

### How Secrets Are Managed

#### 1. **Local Development** (`envs/` folder)
```bash
envs/
├── auth.env          # Auth service secrets
├── payment.env       # Payment service secrets
├── booking.env       # Booking service secrets
└── ...
```

#### 2. **Azure Deployment** (`azure/secrets.env`)
Single file with all production secrets:
```bash
# JWT Secrets (randomly generated 64-char strings)
ACCESS_TOKEN_SECRET=CltGelaQDaBwYauYn+k953Xci8zw1k78kAW+vPl6ioCRpEjHOhromc6fKXs75fF+
REFRESH_TOKEN_SECRET=TZimlIFADYDvDKry6Y9NHZMFJnFQcA3C+aVmYbL1pXVI4jvOMdDcaJBB+mzRMeck

# Internal API Secret (for service-to-service auth)
INTERNAL_API_SECRET=ycwXNI0ivm7KiXUZB5og31ruiU9O3A5E9EKA1MC8+2jfSBpj1+MUHnI7EibSGi1Y

# External Services
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/IRCTC
QUEUE_URL=amqps://username:password@puffin.rmq2.cloudamqp.com/vhost
STRIPE_SECRET_KEY=sk_test_...
GEMINI_API_KEY=AIzaSy...
```

### Environment Variable Flow

#### Backend Services (Runtime Injection)
```bash
# During deployment, secrets passed as --env-vars
az containerapp create --env-vars \
  MONGO_URI=mongodb+srv://... \
  STRIPE_SECRET_KEY=sk_test_...

# Inside container, Node.js reads:
const mongoUri = process.env.MONGO_URI;
const stripeKey = process.env.STRIPE_SECRET_KEY;
```

#### Frontend Services (Build-Time Injection)
```bash
# During Docker build:
docker build \
  --build-arg VITE_API_GATEWAY_URL=https://api-gateway... \
  --build-arg VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...

# Vite reads during build:
const apiUrl = import.meta.env.VITE_API_GATEWAY_URL;

# Gets compiled to JavaScript:
const apiUrl = "https://api-gateway.victoriousstone-300173f5.centralindia.azurecontainerapps.io";

# Result: Hardcoded in bundle, no runtime env vars needed!
```

### Security Best Practices

✅ **What we did right:**
- `azure/secrets.env` in `.gitignore` (not committed to Git)
- Separate secrets for each environment (dev, staging, prod)
- Randomly generated tokens (64-character secure strings)
- Stripe publishable key (safe in frontend - it's meant to be public)
- Stripe secret key (only in backend, never exposed)

🔮 **Future improvement** (Azure Key Vault):
```bash
# Instead of --env-vars, reference Key Vault:
az containerapp create --secrets \
  stripe-key=keyvaultref:https://mern-vault.vault.azure.net/secrets/stripe-key
```

---

## 🌐 Network Architecture

### 1. External Access Flow

```
User Browser
    │
    │ HTTPS (443)
    ▼
┌────────────────────────────────┐
│  Azure Load Balancer           │
│  (Automatic, managed by Azure) │
└────────────────────────────────┘
    │
    ├─── https://web-buyer.victoriousstone-300173f5...
    │         │
    │         ▼
    │    ┌─────────────┐
    │    │  Web-Buyer  │ (Nginx serves static files)
    │    │   Port 80   │
    │    └─────────────┘
    │
    ├─── https://api-gateway.victoriousstone-300173f5...
    │         │
    │         ▼
    │    ┌──────────────┐
    │    │ API Gateway  │ (Routes to backend services)
    │    │  Port 5050   │
    │    └──────────────┘
    │
    └─── https://payment.victoriousstone-300173f5...
              │
              ▼
         ┌─────────────┐
         │   Payment   │ (Receives Stripe webhooks)
         │  Port 5007  │
         └─────────────┘
```

### 2. Internal Service Communication

```
┌──────────────────────────────────────────────────────┐
│       Container Apps Environment (VNet)               │
│                                                       │
│  API Gateway (5050)                                  │
│       │                                               │
│       ├─→ http://auth.internal...             (5001) │
│       ├─→ http://user.internal...             (5008) │
│       ├─→ http://provider.internal...         (5004) │
│       ├─→ http://search.internal...           (5003) │
│       ├─→ http://booking.internal...          (5006) │
│       ├─→ http://pricing.internal...          (5010) │
│       ├─→ https://payment.victoriousstone...  (5007) │
│       └─→ http://agent.internal...            (5020) │
│                                                       │
│  Booking Service                                      │
│       └─→ https://payment.victoriousstone...  (5007) │
│                                                       │
└──────────────────────────────────────────────────────┘
```

**Key Points:**
- **Internal services**: `.internal.` in URL → only accessible within environment
- **External services**: Regular subdomain → accessible from internet
- **DNS resolution**: Automatic within Container Apps Environment
- **No IP addresses**: Use DNS names (resilient to scaling/restarts)

### 3. Frontend Static File Serving

#### Nginx Configuration (`web-buyer/nginx.conf`)
```nginx
server {
    listen 80;
    root /usr/share/nginx/html;  # ← Where our built files are
    
    # React Router support
    location / {
        try_files $uri $uri/ /index.html;  # ← Always serve index.html for client-side routing
    }
    
    # Cache static assets
    location ~* \.(js|css|png|jpg|svg)$ {
        expires 1y;  # ← Browser caches for 1 year
    }
}
```

**How it works:**
1. User requests `/bookings` → Nginx serves `index.html`
2. React Router reads URL → Renders `BookingsPage` component
3. JavaScript bundle includes API URL (from build args)
4. Makes API call: `https://api-gateway.victoriousstone-300173f5...`

---

## 📊 Monitoring & Observability

### 1. Application Insights Setup

```bash
# Get connection string
APPINSIGHTS_KEY="InstrumentationKey=a61e3a22-32a2-43da-a778-b56d95d21623;..."

# Connect service
az containerapp update \
  --name api-gateway \
  --set-env-vars \
    APPLICATIONINSIGHTS_CONNECTION_STRING="$APPINSIGHTS_KEY"
```

**What gets tracked:**
- HTTP requests (URL, method, status, duration)
- Dependencies (MongoDB, RabbitMQ, Stripe API calls)
- Exceptions & errors
- Custom events

### 2. Container Logs

```bash
# View real-time logs
az containerapp logs show \
  --name payment \
  --resource-group mern-micro-rg \
  --follow

# Example output:
# [WEBHOOK] Received headers: host,content-type,stripe-signature
# [WEBHOOK] stripe-signature present: true
# ✅ Payment succeeded for booking 690e64e209ec797112275589
# 📤 SUCCESS confirmation sent to queue
```

### 3. Azure Portal Dashboards

**Application Insights Dashboard:**
```
https://portal.azure.com/#@/resource/subscriptions/82451ea8-e4e5-4b99-8618-d7712d50cc65/resourceGroups/mern-micro-rg/providers/Microsoft.Insights/components/mern-micro-insights/overview
```

**Metrics you can see:**
- Requests per second
- Average response time
- Failure rate
- User sessions
- Dependency calls

**Cost Analysis:**
```
https://portal.azure.com/#view/Microsoft_Azure_CostManagement/Menu/~/costanalysis/...
```

**What you can track:**
- Daily/monthly costs
- Cost by service
- Budget alerts
- Forecasts

---

## 🔄 Complete Request Flow Example

### Example: User Makes a Booking & Payment

#### Step 1: User Searches for Trains
```
1. Browser → https://web-buyer.victoriousstone-300173f5.../
2. Nginx serves index.html + app.js bundle
3. React renders SearchPage
4. User searches "Delhi to Mumbai"
5. JavaScript calls: 
   fetch('https://api-gateway.../api/search/trains', {
     method: 'POST',
     body: JSON.stringify({ from: 'Delhi', to: 'Mumbai' })
   })
```

#### Step 2: API Gateway Routes Request
```
6. API Gateway receives request at port 5050
7. Checks JWT token in Authorization header
8. Routes to search service:
   POST http://search.internal.../trains
9. Search service queries MongoDB Atlas
10. Returns train list to API Gateway
11. API Gateway returns to frontend
```

#### Step 3: User Creates Booking
```
12. User selects train, clicks "Book"
13. Frontend calls:
    POST https://api-gateway.../api/bookings
14. API Gateway → Booking Service
15. Booking Service:
    - Checks seat availability (MongoDB)
    - Creates booking (status: PENDING)
    - Calls Pricing Service for price
    - Returns booking ID
```

#### Step 4: Payment Processing
```
16. Frontend shows Stripe payment form
17. User enters card: 4242 4242 4242 4242
18. JavaScript calls Stripe API (directly):
    stripe.confirmPayment({
      elements: cardElement,
      confirmParams: {
        return_url: 'https://web-buyer.../success'
      }
    })
19. Stripe processes card (NOT through our backend!)
20. Stripe returns: { status: 'succeeded', id: 'pi_...' }
```

#### Step 5: Webhook Confirmation
```
21. Stripe sends webhook:
    POST https://payment.victoriousstone-300173f5.../stripe-webhook
    Headers: { stripe-signature: "..." }
    Body: {
      type: "payment_intent.succeeded",
      data: { id: "pi_...", amount: 1500 }
    }

22. Payment Service:
    - Verifies signature with STRIPE_WEBHOOK_SECRET
    - Extracts booking ID from metadata
    - Publishes to RabbitMQ:
      Queue: payment_confirmations
      Message: { bookingId: "690e64e2...", status: "SUCCESS" }

23. Booking Worker (background):
    - Consumes message from RabbitMQ
    - Updates booking in MongoDB: status = CONFIRMED
    - Sends confirmation email (if implemented)

24. Frontend polls:
    GET /api/bookings/690e64e2...
    Response: { status: "CONFIRMED" }
    Shows success message!
```

---

## 📈 Scaling & Cost Optimization

### Auto-Scaling Configuration

```bash
# Current setup
--min-replicas 1 --max-replicas 3

# What triggers scaling:
- CPU > 70% for 30 seconds → Scale up
- CPU < 30% for 5 minutes → Scale down
- HTTP queue length > 100 → Scale up
```

**Example scenario:**
- Normal: 1 replica per service (~11 containers)
- Traffic spike: 3 replicas per service (~33 containers)
- Night time: Can scale to 0 (not configured currently)

### Cost Breakdown

```
Monthly Estimate:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Container Apps (11 apps)      ~$20-25
Azure Container Registry       ~$5
Log Analytics                  ~$3-5
Application Insights           ~$0-3
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TOTAL                          ~$28-38/month

With $100 Azure credit: 2.5-3.5 months runtime
```

**Cost optimization tips:**
1. Enable scale-to-zero for dev environment
2. Use smaller CPU/memory for less-used services
3. Set up Azure Budgets with alerts
4. Review logs retention (default: 30 days)

---

## 🎯 Key Takeaways

### What Makes This Professional?

✅ **Microservices Architecture**
- Single responsibility per service
- Independent scaling
- Fault isolation (one service fails ≠ all fail)

✅ **Containerization**
- Consistent environments (dev = production)
- Easy rollbacks (just deploy previous image)
- Multi-stage builds (small images)

✅ **Cloud-Native Deployment**
- Serverless containers (no server management)
- Auto-scaling
- Built-in monitoring
- Automatic HTTPS

✅ **Security Best Practices**
- Secrets not in Git
- Internal vs external networking
- JWT authentication
- Environment variable isolation

✅ **CI/CD Ready**
- Reproducible builds (Dockerfiles)
- Version-tagged images
- Infrastructure as Code (could add Bicep/Terraform)

---

## 📚 Quick Reference Commands

### Build & Push
```bash
# Backend service
docker build -t cs455mernmicro.azurecr.io/SERVICE:TAG .
docker push cs455mernmicro.azurecr.io/SERVICE:TAG

# Frontend with args
docker build \
  --build-arg VITE_API_GATEWAY_URL=https://... \
  --build-arg VITE_STRIPE_PUBLISHABLE_KEY=pk_test_... \
  -t cs455mernmicro.azurecr.io/FRONTEND:TAG .
docker push cs455mernmicro.azurecr.io/FRONTEND:TAG
```

### Deploy/Update
```bash
# Create new container app
az containerapp create --name SERVICE --image IMAGE --env-vars KEY=VALUE ...

# Update existing container app
az containerapp update --name SERVICE --image NEW_IMAGE

# Update environment variables only
az containerapp update --name SERVICE --set-env-vars KEY=NEW_VALUE
```

### Monitor
```bash
# View logs
az containerapp logs show --name SERVICE --follow

# Check status
az containerapp show --name SERVICE --query properties.runningStatus

# List all apps
az containerapp list --query "[].{Name:name, Status:properties.runningStatus}"
```

### Cost Management
```bash
# View current costs
az consumption usage list --start-date 2025-11-01 --end-date 2025-11-10

# Set budget alert
az consumption budget create \
  --budget-name monthly-limit \
  --amount 50 \
  --time-grain Monthly
```

---

## 🎤 Presentation Script

**When explaining to others, follow this flow:**

1. **Start with the problem**: "We built a train booking system like IRCTC with 11 microservices"

2. **Explain the architecture**: Show the diagram - frontend → API gateway → backend services → external APIs

3. **Walk through Docker**: "Each service is containerized. Backend is simple Node.js. Frontend uses multi-stage builds to create tiny static sites."

4. **Show Azure services**: "We use Container Registry to store images, Container Apps to run them, and Application Insights to monitor."

5. **Demonstrate the flow**: Pick one request (like booking) and walk through every step from browser to database and back.

6. **Highlight the wins**: Auto-scaling, no server management, automatic HTTPS, built-in monitoring, costs only $30/month.

7. **Show the portal**: Open Azure Portal and demonstrate live logs, metrics, and cost tracking.

**Practice answering:**
- "How do environment variables work in the frontend?" → Baked during build, not runtime
- "Why is payment service external?" → Stripe webhooks need to reach it
- "How does auto-scaling work?" → CPU/memory metrics trigger replica scaling
- "What happens if a service crashes?" → Container Apps restarts it automatically

---

**Document created**: November 10, 2025  
**Project**: MERN Microservices Train Booking System  
**Azure Resource Group**: mern-micro-rg  
**Region**: Central India
