#!/bin/bash

# --- simulate_booking.sh ---
# Simulates a single buyer signing up, logging in, and attempting one booking.

# Argument: <BuyerID>
BUYER_ID=$1

# --- Configuration ---
GATEWAY_URL="http://localhost:5050"
AUTH_URL="$GATEWAY_URL/api/auth"
BOOKING_URL="$GATEWAY_URL/api/booking"
BUYER_EMAIL="buyer-loadtest-$BUYER_ID@example.com"
BUYER_PASSWORD="password123"

# --- 1. Sign Up Buyer ---
curl -s -X POST "$AUTH_URL/signup" -H "Content-Type: application/json" -d "{\"name\":\"LoadTestBuyer-$BUYER_ID\",\"email\":\"$BUYER_EMAIL\",\"password\":\"$BUYER_PASSWORD\",\"role\":\"buyer\"}" > /dev/null

# --- 2. Log In to get Token ---
BUYER_TOKEN=$(curl -s -X POST "$AUTH_URL/login" -H "Content-Type: application/json" -d "{\"email\":\"$BUYER_EMAIL\",\"password\":\"$BUYER_PASSWORD\"}" | jq -r '.accessToken')
if [ -z "$BUYER_TOKEN" ] || [ "$BUYER_TOKEN" == "null" ]; then
    echo "FAIL: Buyer $BUYER_ID login failed." | tee -a "$(dirname "$0")/failures.log"
    exit 1
fi

# --- 3. Pick a Random Schedule from the Inventory ---
# 'shuf' is a great Linux utility to pick a random line from a file
INVENTORY_LINE=$(shuf -n 1 "$(dirname "$0")/inventory.txt")
if [ -z "$INVENTORY_LINE" ]; then
    echo "FAIL: Buyer $BUYER_ID could not find any inventory." | tee -a "$(dirname "$0")/failures.log"
    exit 1
fi

# Parse the line to get booking details
IFS=',' read -r TRAIN_ID SCHEDULE_ID FROM_INDEX TO_INDEX FROM_CODE TO_CODE COACH_ID SEATS <<< "$INVENTORY_LINE"

# --- 4. Attempt to Book ---
RESPONSE=$(curl -s -w "\\n%{http_code}" -X POST "$BOOKING_URL" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $BUYER_TOKEN" \
  -d "{\"trainId\":\"$TRAIN_ID\",\"scheduleId\":\"$SCHEDULE_ID\",\"fromIndex\":$FROM_INDEX,\"toIndex\":$TO_INDEX,\"fromStationCode\":\"$FROM_CODE\",\"toStationCode\":\"$TO_CODE\",\"coachId\":\"$COACH_ID\",\"numberOfSeats\":$SEATS}")

echo "--- Server Response ---"
echo "$RESPONSE"
echo "-----------------------"

HTTP_CODE=$(echo "$RESPONSE" | tail -n 1)
BODY=$(echo "$RESPONSE" | head -n -1)

# --- 5. Log the Result ---
if [ "$HTTP_CODE" == "202" ]; then
    BOOKING_ID=$(echo "$BODY" | jq -r '.bookingId')
    echo "SUCCESS: Buyer $BUYER_ID initiated booking $BOOKING_ID" >> "$(dirname "$0")/successes.log"
else
    ERROR_MSG=$(echo "$BODY" | jq -r '.error')
    echo "FAIL: Buyer $BUYER_ID failed to book. Status: $HTTP_CODE, Error: $ERROR_MSG" >> "$(dirname "$0")/failures.log"
fi