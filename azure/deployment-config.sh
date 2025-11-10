#!/bin/bash

# ============================================
# AZURE DEPLOYMENT CONFIGURATION
# ============================================
# This file contains Azure resource names and URLs
# It will be updated as we deploy resources
# ============================================

# Azure Resource Information
export RESOURCE_GROUP="mern-micro-rg"
export LOCATION="centralindia"
export ACR_NAME="cs455mernmicro"
export ACR_LOGIN_SERVER="cs455mernmicro.azurecr.io"
export CONTAINER_ENV="mern-micro-env"

# Service Configuration
export CPU_BACKEND="0.25"
export MEMORY_BACKEND="0.5Gi"
export CPU_FRONTEND="0.5"
export MEMORY_FRONTEND="1Gi"
export MIN_REPLICAS="1"
export MAX_REPLICAS="3"

# Service URLs (will be populated after deployment)
export AUTH_URL=""
export USER_URL=""
export PROVIDER_URL=""
export SEARCH_URL=""
export BOOKING_URL=""
export PRICING_URL=""
export PAYMENT_URL=""
export AGENT_URL=""
export API_GATEWAY_URL=""
export WEB_BUYER_URL=""
export WEB_PROVIDER_URL=""

# Deployment Status
export DEPLOYMENT_DATE=""
export DEPLOYMENT_STATUS="NOT_STARTED"

echo "Azure deployment configuration loaded"
echo "Resource Group: $RESOURCE_GROUP"
echo "Location: $LOCATION"
echo "Container Registry: $ACR_LOGIN_SERVER"
