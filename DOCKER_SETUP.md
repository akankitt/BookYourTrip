# 🐳 Docker Deployment Guide

Complete guide to building and running the MERN Microservices Train Booking System using Docker.

IMP:
Hotspot kar ke build karna iitk wifi pe nahi hoga
---

## 📋 Prerequisites

### 1. Install Docker Desktop

#### **Windows**
1. Download [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop/)
2. Run the installer
3. Enable WSL 2 backend (recommended)
4. Restart your computer
5. Verify installation:
   ```powershell
   docker --version
   docker-compose --version
   ```

#### **macOS**
1. Download [Docker Desktop for Mac](https://www.docker.com/products/docker-desktop/)
2. Drag Docker.app to Applications folder
3. Open Docker from Applications
4. Verify installation:
   ```bash
   docker --version
   docker-compose --version
   ```

#### **Linux (Ubuntu/Debian)**
```bash
# Update package index
sudo apt-get update

# Install Docker
sudo apt-get install docker.io docker-compose -y

# Add your user to docker group (to run without sudo)
sudo usermod -aG docker $USER

# Log out and back in, then verify
docker --version
docker-compose --version
```

### 2. Required External Services

You need access to:
- **MongoDB** (Cloud - MongoDB Atlas recommended)
- **RabbitMQ** (Cloud - CloudAMQP recommended)

> **Note:** These are already configured in the env files. If you need to change them, update the respective files in the `envs/` directory.

---

## 🚀 Quick Start

### Step 1: Clone the Repository
```bash
git clone <repository-url>
cd mern-micro
```

### Step 2: Navigate to Infrastructure Directory
```bash
cd infra
```

### Step 3: Start All Services
```bash
docker-compose up -d
```

This command will:
- Build all Docker images (first time only - takes 5-10 minutes)
- Create the internal network
- Start all 13 containers
- Map ports to your local machine

### Step 4: Access the Applications

Once all containers are running:

| Service | URL | Description |
|---------|-----|-------------|
| **Web Buyer (Customer)** | http://localhost:8080 | Customer-facing application |
| **Web Provider** | http://localhost:8081 | Provider-facing application |
| **API Gateway** | http://localhost:5050 | Backend API endpoint |

---

## 🔨 Build Commands

### Build All Services
```bash
# From the infra directory
docker-compose build
```

### Build Specific Service
```bash
docker-compose build api-gateway
docker-compose build web-buyer
```

### Build Without Cache (Force Rebuild)
```bash
docker-compose build --no-cache
```

### Build and Start Services
```bash
# Build and start all services
docker-compose up -d --build

# Build and start specific services
docker-compose up -d --build web-buyer web-provider
```

---

## 📦 Container Management

### View Running Containers
```bash
# Using docker-compose
docker-compose ps

# Using docker
docker ps
```

### Start Services
```bash
# Start all services
docker-compose up -d

# Start specific service
docker-compose up -d api-gateway
```

### Stop Services
```bash
# Stop all services
docker-compose down

# Stop specific service
docker-compose stop api-gateway
```

### Restart Services
```bash
# Restart all services
docker-compose restart

# Restart specific service
docker-compose restart api-gateway
```

### Remove Everything (Clean Slate)
```bash
# Stop and remove containers, networks
docker-compose down

# Stop and remove containers, networks, volumes (⚠️ deletes data)
docker-compose down -v
```

---

## 📊 Monitoring & Debugging

### View Logs

#### All Services
```bash
# Show all logs
docker-compose logs

# Follow logs in real-time
docker-compose logs -f

# Show last 100 lines
docker-compose logs --tail=100
```

#### Specific Service
```bash
# View specific service logs
docker-compose logs api-gateway
docker-compose logs web-buyer

# Follow specific service logs
docker-compose logs -f booking-service

# Last 50 lines of specific service
docker-compose logs --tail=50 payment-service
```

#### Using Docker Commands
```bash
# View container logs
docker logs <container-name>

# Follow logs
docker logs -f api-gateway

# Last 100 lines
docker logs --tail=100 auth-service
```

### Check Resource Usage
```bash
# View CPU and memory usage
docker stats

# Specific container
docker stats api-gateway
```

### Access Container Shell
```bash
# Using docker-compose
docker-compose exec api-gateway sh

# Using docker
docker exec -it api-gateway sh
```

### Inspect Container/Network
```bash
# Inspect container
docker inspect api-gateway

# Inspect network
docker network inspect infra_mern-micro-network
```

---

## 🔧 Troubleshooting

### Problem: Port Already in Use

**Error:** `Bind for 0.0.0.0:8080 failed: port is already allocated`

**Solution:**
```bash
# Find process using the port (Linux/Mac)
sudo lsof -i :8080
kill -9 <PID>

# Windows
netstat -ano | findstr :8080
taskkill /PID <PID> /F

# Or change port in docker-compose.yml
ports:
  - "8082:80"  # Changed from 8080
```

### Problem: Container Keeps Restarting

**Check logs:**
```bash
docker-compose logs <service-name>
```

**Common causes:**
- Missing environment variables
- Database connection failure
- Port conflicts
- Application crash on startup

### Problem: Cannot Connect to Service

**Check if container is running:**
```bash
docker-compose ps
```

**Check network connectivity:**
```bash
# Ping from one container to another
docker exec web-buyer ping -c 2 api-gateway
```

**Restart the service:**
```bash
docker-compose restart <service-name>
```

### Problem: Out of Disk Space

**Check disk usage:**
```bash
docker system df
```

**Clean up unused resources:**
```bash
# Remove stopped containers
docker container prune

# Remove unused images
docker image prune -a

# Remove unused volumes
docker volume prune

# Remove everything unused
docker system prune -a
```

### Problem: Build Fails with Cache Issues

**Solution:**
```bash
# Clear build cache and rebuild
docker-compose build --no-cache <service-name>
```

### Problem: DNS Resolution Fails

**Solution:** Add DNS servers to docker-compose.yml (already configured):
```yaml
services:
  api-gateway:
    dns:
      - 8.8.8.8
      - 8.8.4.4
```

---

## 🔄 Update Workflow

When you make code changes:

### Frontend Changes (React)
```bash
# Rebuild and restart frontend
cd infra
docker-compose up -d --build web-buyer
# Or
docker-compose up -d --build web-provider
```

### Backend Changes (Node.js Services)
```bash
# Rebuild and restart specific service
docker-compose up -d --build api-gateway

# Restart without rebuild (if only code changed, no dependencies)
docker-compose restart api-gateway
```

### Environment Variable Changes
```bash
# Edit the env file
nano ../envs/api-gateway.env

# Restart the service to load new variables
docker-compose restart api-gateway
```

---

## 📁 Project Structure

```
mern-micro/
├── apps/
│   ├── web-buyer/          # Customer frontend (React + Nginx)
│   │   ├── Dockerfile      # Multi-stage build: node → nginx
│   │   └── nginx.conf      # Proxy /api/ to api-gateway:5050
│   └── web-provider/       # Provider frontend (React + Nginx)
│       ├── Dockerfile
│       └── nginx.conf
├── services/
│   ├── api-gateway/        # Main entry point for all API requests
│   ├── auth/               # Authentication service
│   ├── booking/            # Booking service with worker
│   ├── payment/            # Stripe payment integration
│   ├── provider/           # Train/schedule management
│   ├── search/             # Train search functionality
│   ├── pricing/            # Dynamic pricing
│   ├── user/               # User profile management
│   └── agent/              # AI agent service
├── envs/                   # Environment variables for each service
│   ├── api-gateway.env
│   ├── auth.env
│   ├── booking.env
│   ├── payment.env
│   └── ...
└── infra/
    └── docker-compose.yml  # Orchestration configuration
```

---

## 🌐 Network Architecture

### Internal Docker Network: `mern-micro-network`

All containers communicate through a private bridge network:

```
┌─────────────────────────────────────────────────────────┐
│           Docker Network: mern-micro-network            │
│                                                         │
│  ┌──────────────┐         ┌──────────────┐            │
│  │  web-buyer   │────────▶│ api-gateway  │            │
│  │   (nginx)    │         │  (Express)   │            │
│  │  Port: 80    │         │  Port: 5050  │            │
│  └──────────────┘         └──────┬───────┘            │
│        ▲                          │                     │
│        │                          ├───────────────┐     │
│   Port 8080                       ▼               ▼     │
│   (mapped)          ┌─────────────────┐  ┌────────────┐│
│                     │  auth-service   │  │  user-     ││
│                     │  Port: 5001     │  │  service   ││
│                     └─────────────────┘  │  Port: 5008││
│                                          └────────────┘│
│                           ... (9 backend services)     │
└─────────────────────────────────────────────────────────┘
```

**Key Points:**
- Containers use **service names** as hostnames (e.g., `http://api-gateway:5050`)
- Internal communication happens on **container ports**
- External access uses **mapped ports** (e.g., 8080:80)
- Only API Gateway and frontends are exposed to the host

---

## 🔐 Security Configuration

### Environment Variables

All sensitive credentials are stored in `envs/*.env` files:

```bash
# Example: envs/auth.env
MONGO_URI=mongodb+srv://...
ACCESS_TOKEN_SECRET=your-secret-here
REFRESH_TOKEN_SECRET=your-secret-here
INTERNAL_API_SECRET=shared-secret-for-services
```

### Internal API Security

All backend services verify requests using `x-internal-secret` header:

```javascript
// Set by API Gateway
proxyReq.setHeader('x-internal-secret', process.env.INTERNAL_API_SECRET);

// Verified by backend services
if (req.headers['x-internal-secret'] !== process.env.INTERNAL_API_SECRET) {
    return res.status(403).json({ error: 'Forbidden' });
}
```

### Stripe Configuration

**Backend (envs/payment.env):**
```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

**Frontend (Build Args in docker-compose.yml):**
```yaml
build:
  args:
    VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

> **Note:** The Stripe publishable key is safe to expose in the frontend build. It's designed to be public.

---

## 🎯 Complete Deployment Steps

### For First-Time Setup

```bash
# 1. Navigate to project directory
cd mern-micro/infra

# 2. Build all images (takes 5-10 minutes)
docker-compose build

# 3. Start all services
docker-compose up -d

# 4. Verify all containers are running
docker-compose ps

# 5. Check logs for any errors
docker-compose logs

# 6. Access applications
# - Customer App: http://localhost:8080
# - Provider App: http://localhost:8081
```

### For Production Deployment

```bash
# 1. Stop and remove existing containers
docker-compose down

# 2. Pull latest code
git pull origin master

# 3. Rebuild images
docker-compose build --no-cache

# 4. Start services
docker-compose up -d

# 5. Verify deployment
docker-compose ps
docker-compose logs -f
```

---

## 📈 Scaling Services

To run multiple instances of a service:

```bash
# Scale booking service to 3 instances
docker-compose up -d --scale booking=3

# Scale search service to 2 instances
docker-compose up -d --scale search=2
```

> **Note:** Only stateless services should be scaled. Services like `api-gateway` should remain at 1 instance unless you configure a load balancer.

---

## 🧹 Maintenance Commands

### Weekly Cleanup
```bash
# Remove unused images and containers
docker system prune

# Check disk usage
docker system df
```

### Update Dependencies
```bash
# Rebuild with latest base images
docker-compose build --pull --no-cache

# Restart services
docker-compose up -d
```

### Backup Volumes (if using local volumes)
```bash
# List volumes
docker volume ls

# Backup a volume
docker run --rm -v <volume-name>:/data -v $(pwd):/backup \
  alpine tar czf /backup/backup.tar.gz /data
```

---

## 📚 Additional Resources

### Docker Desktop Dashboard
- View containers, images, volumes visually
- Monitor resource usage
- Access logs and terminal
- Manage networks

### Useful Commands Reference

```bash
# View all containers
docker ps -a

# View all images
docker images

# View networks
docker network ls

# View volumes
docker volume ls

# Remove specific container
docker rm <container-name>

# Remove specific image
docker rmi <image-name>

# Follow logs with timestamp
docker-compose logs -f --timestamps

# Execute command in running container
docker-compose exec <service> <command>
```

---

## 🎓 What Happens Behind the Scenes

### Docker Compose Workflow

1. **Reads `docker-compose.yml`** - Understands service definitions, networks, dependencies
2. **Creates Network** - Sets up `mern-micro-network` bridge network
3. **Builds Images** - Runs Dockerfile for each service (if not already built)
4. **Creates Containers** - Instantiates containers from images
5. **Injects Environment Variables** - Loads `.env` files into containers
6. **Maps Ports** - Exposes container ports to host machine
7. **Starts Services** - Runs containers in dependency order
8. **Configures DNS** - Sets up service name resolution within network

### Multi-Stage Builds (Frontend)

```dockerfile
# Stage 1: Build React app
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build  # Creates optimized production build

# Stage 2: Serve with Nginx
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

**Benefits:**
- ✅ Smaller final image (only contains built files + nginx)
- ✅ No dev dependencies in production
- ✅ Faster startup and deployment

### Nginx as Reverse Proxy

```nginx
# Serve React static files
location / {
    root /usr/share/nginx/html;
    try_files $uri /index.html;  # SPA routing
}

# Proxy API requests to backend
location /api/ {
    proxy_pass http://api-gateway:5050;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
}
```

**Why this works:**
- ✅ Solves CORS issues (same origin for frontend + API)
- ✅ Single endpoint for all requests
- ✅ Backend services stay internal (not exposed to host)

### Docker Network DNS Resolution

When a container makes a request to `http://api-gateway:5050`:

1. **DNS Lookup** - Docker's internal DNS resolves `api-gateway` to container IP
2. **Network Routing** - Request routes through bridge network
3. **Connection** - Container receives request on port 5050
4. **Response** - Returns through same network path

**No hardcoded IPs needed!** 🎉

---

## ✅ Verification Checklist

After deployment, verify:

- [ ] All 13 containers are running (`docker-compose ps`)
- [ ] No containers in restart loop (`docker-compose ps` shows "Up")
- [ ] Frontend loads at http://localhost:8080
- [ ] Can login/signup successfully
- [ ] Provider can create trains and schedules
- [ ] Search returns results
- [ ] Booking flow completes
- [ ] Payment integration works
- [ ] No errors in logs (`docker-compose logs`)

---

## 🆘 Getting Help

If you encounter issues:

1. **Check logs first:**
   ```bash
   docker-compose logs <service-name>
   ```

2. **Verify network connectivity:**
   ```bash
   docker network inspect infra_mern-micro-network
   ```

3. **Restart problematic service:**
   ```bash
   docker-compose restart <service-name>
   ```

4. **Rebuild from scratch:**
   ```bash
   docker-compose down -v
   docker-compose build --no-cache
   docker-compose up -d
   ```

---

## 📝 Summary

This Docker setup provides:

✅ **13 containerized services** (2 frontends, 9 backend services, 1 API gateway)  
✅ **Isolated environment** - Each service in its own container  
✅ **Easy deployment** - Single command to start everything  
✅ **Development-Production parity** - Same setup everywhere  
✅ **Service discovery** - Automatic DNS resolution  
✅ **Security** - Internal network isolation + secret management  
✅ **Scalability** - Can easily scale individual services  
✅ **Cross-platform** - Works on Windows, macOS, Linux  