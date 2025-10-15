#!/bin/bash

# --- setup_inventory.sh ---
# Simulates a provider signing up, logging in, and creating inventory.

# Arguments: <ProviderID> <NumTrains> <NumSchedulesPerTrain>
PROVIDER_ID=$1
NUM_TRAINS=$2
NUM_SCHEDULES=$3

# --- Configuration ---
GATEWAY_URL="http://localhost:5050"
AUTH_URL="$GATEWAY_URL/api/auth"
PROVIDER_URL="$GATEWAY_URL/api/provider"
PROVIDER_EMAIL="provider-loadtest-$PROVIDER_ID@example.com"
PROVIDER_PASSWORD="password123"

# --- 1. Sign Up Provider ---
# Try to sign up the provider. We will ignore the output and any errors (like "user already exists").
# The important part is ensuring the user exists for the login step that follows.
curl -s -X POST "$AUTH_URL/signup" -H "Content-Type: application/json" -d "{\"name\":\"LoadTestProvider-$PROVIDER_ID\",\"email\":\"$PROVIDER_EMAIL\",\"password\":\"$PROVIDER_PASSWORD\",\"role\":\"provider\"}" > /dev/null
echo "Ensured provider $PROVIDER_ID exists."

# --- 2. Log In to get Token ---
echo "Attempting to log in Provider $PROVIDER_ID..."
LOGIN_RESPONSE=$(curl -s -X POST "$AUTH_URL/login" -H "Content-Type: application/json" -d "{\"email\":\"$PROVIDER_EMAIL\",\"password\":\"$PROVIDER_PASSWORD\"}")
PROVIDER_TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.accessToken')
if [ -z "$PROVIDER_TOKEN" ] || [ "$PROVIDER_TOKEN" == "null" ]; then
    echo "Provider $PROVIDER_ID login failed."
    exit 1
fi

# --- 3. Create Trains and Schedules ---
for i in $(seq 1 $NUM_TRAINS); do
    # Generate a 4-digit train number. This is a simple way to create a unique number for the test.
    # It combines the provider ID and a random number to ensure uniqueness.
    TRAIN_NUMBER=$((10000 + RANDOM % 90000))
    echo "Creating Train #$i with number: $TRAIN_NUMBER..."
    TRAIN_RESPONSE=$(curl -s -X POST "$PROVIDER_URL/trains" \
      -H "Content-Type: application/json" -H "Authorization: Bearer $PROVIDER_TOKEN" \
      -d "{\"name\":\"Load Test Train $TRAIN_NUMBER\",\"number\":\"$TRAIN_NUMBER\",\"startStationCode\":\"NDLS\",\"endStationCode\":\"BCT\",\"stops\":[{\"index\":0,\"code\":\"NDLS\",\"arrivalTime\":null,\"departureTime\":\"10:00\",\"dayOffset\":0},{\"index\":1,\"code\":\"BCT\",\"arrivalTime\":\"20:00\",\"departureTime\":null,\"dayOffset\":0}],\"coaches\":[{\"coachId\":\"S1\",\"type\":\"Sleeper\",\"totalSeats\":50}]}")
    echo "Train Response: $TRAIN_RESPONSE"
    
    TRAIN_ID=$(echo "$TRAIN_RESPONSE" | jq -r '._id')

    if [ -z "$TRAIN_ID" ] || [ "$TRAIN_ID" == "null" ]; then
        echo "Train creation failed. Skipping schedule creation."
        continue # Skip if train creation failed
    fi

    # Create schedules for the next N days
    for j in $(seq 1 $NUM_SCHEDULES); do
        SCHEDULE_DATE=$(date -d "+$j days" +%Y-%m-%d)
        echo "Creating Schedule #$j for Train $TRAIN_ID on $SCHEDULE_DATE..."
        SCHEDULE_RESPONSE=$(curl -s -X POST "$PROVIDER_URL/schedules" \
          -H "Content-Type: application/json" -H "Authorization: Bearer $PROVIDER_TOKEN" \
          -d "{\"trainId\":\"$TRAIN_ID\",\"date\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"status\":\"active\",\"legs\":[{\"startStationIndex\":0,\"endStationIndex\":1,\"detailsByCoach\":[{\"coachId\":\"S1\",\"seatsLeft\":50,\"totalSeats\":50,\"price\":1000}]}]}")
        echo "Schedule Response: $SCHEDULE_RESPONSE"
        
        SCHEDULE_ID=$(echo "$SCHEDULE_RESPONSE" | jq -r '._id')

        if [ -n "$SCHEDULE_ID" ] && [ "$SCHEDULE_ID" != "null" ]; then
            # Output the data in a comma-separated format for the buyer script to use
            echo "$TRAIN_ID,$SCHEDULE_ID,0,1,NDLS,BCT,S1,1" >> "$(dirname "$0")/inventory.txt"
            echo "Added to inventory.txt"
        else
            echo "Schedule creation failed."
        fi
        echo -e "\n"
    done
done