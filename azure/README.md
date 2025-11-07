# Azure Deployment Configuration

This directory contains Azure-specific configuration files for deploying your MERN microservices application to Azure Container Apps.

## 📁 Directory Structure

```
azure/
├── secrets.env              # Production secrets (DO NOT COMMIT!)
├── deployment-config.sh     # Azure resource names and URLs
├── envs/                    # Azure-specific environment files
│   ├── api-gateway.env
│   ├── auth.env
│   ├── user.env
│   ├── provider.env
│   ├── search.env
│   ├── booking.env
│   ├── pricing.env
│   ├── payment.env
│   └── agent.env
└── README.md               # This file
```

## 🔐 Security

All files in this directory contain production secrets and are excluded from Git via `.gitignore`:
- `azure/secrets.env` - Master secrets file
- `azure/envs/*.env` - Service-specific environment configurations

**NEVER commit these files to version control!**

## 🔑 Generated Secrets

The following production-grade secrets have been generated:

1. **ACCESS_TOKEN_SECRET** - JWT access token signing key (48 bytes, base64)
2. **REFRESH_TOKEN_SECRET** - JWT refresh token signing key (48 bytes, base64)
3. **INTERNAL_API_SECRET** - Internal service-to-service authentication (48 bytes, base64)

All secrets are cryptographically secure random values generated using OpenSSL.

## 📝 Configuration Files Explained

### `secrets.env`
Master file containing all secrets used across services. Reference this when deploying.

### `deployment-config.sh`
Bash script that defines Azure resource names and will be updated with service URLs as we deploy.

### `envs/*.env`
Service-specific environment variable files ready for Azure Container Apps deployment.

**Placeholders to be filled during deployment:**
- `PLACEHOLDER_AUTH_URL` → Auth service Azure FQDN
- `PLACEHOLDER_USER_URL` → User service Azure FQDN
- `PLACEHOLDER_PROVIDER_URL` → Provider service Azure FQDN
- `PLACEHOLDER_SEARCH_URL` → Search service Azure FQDN
- `PLACEHOLDER_BOOKING_URL` → Booking service Azure FQDN
- `PLACEHOLDER_PRICING_URL` → Pricing service Azure FQDN
- `PLACEHOLDER_PAYMENT_URL` → Payment service Azure FQDN
- `PLACEHOLDER_AGENT_URL` → Agent service Azure FQDN
- `PLACEHOLDER_API_GATEWAY_URL` → API Gateway Azure FQDN
- `PLACEHOLDER_FRONTEND_URLS` → Frontend Azure FQDNs (for CORS)

## ✅ Cloud-Ready Changes

### What's Fixed:
1. ✅ **Strong Secrets Generated** - Replaced weak default secrets
2. ✅ **Database Connection** - Using MongoDB Atlas (already cloud-ready)
3. ✅ **Service URLs** - Placeholders ready for Azure FQDNs
4. ✅ **CORS Configuration** - Placeholder for actual frontend URLs
5. ✅ **Separate Configs** - Local dev files untouched

### What Stays Local:
- Your `envs/*.env` files still point to localhost (Docker Compose works)
- Local development is completely unaffected

## 🚀 Next Steps

1. **Build Docker images** - Tag with ACR registry URL
2. **Push to Azure Container Registry** - Upload all 11 images
3. **Deploy services** - Create Container Apps with these env files
4. **Update placeholders** - Replace with actual Azure FQDNs after deployment
5. **Update CORS** - Add frontend URLs to api-gateway and auth services

## 📊 Deployment Checklist

- [x] Generate production secrets
- [x] Create Azure-specific env files
- [x] Configure .gitignore to protect secrets
- [ ] Build and push Docker images to ACR
- [ ] Create Container Apps Environment
- [ ] Deploy internal services (auth, user, provider, etc.)
- [ ] Deploy API Gateway
- [ ] Deploy frontends
- [ ] Update CORS configuration
- [ ] Test end-to-end functionality

## ⚠️ Important Notes

1. **Stripe Secret Key**: Update `STRIPE_SECRET_KEY` in `secrets.env` and `payment.env` with your actual Stripe secret key
2. **MongoDB Atlas**: Ensure your MongoDB Atlas cluster allows connections from Azure IPs (0.0.0.0/0 or specific Azure region)
3. **API Keys**: Verify all API keys (Gemini, Stripe) are valid and have proper permissions

## 🔄 Updating Configuration

If you need to regenerate secrets:
```bash
openssl rand -base64 48
```

To update a service configuration:
1. Edit the corresponding file in `azure/envs/`
2. Redeploy the service with updated env vars

---

**Ready for deployment!** Your application is now cloud-ready with proper security configurations.
