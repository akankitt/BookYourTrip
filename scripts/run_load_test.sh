#!/bin/bash

# --- run_load_test.sh ---
# The master script to orchestrate the entire load test.

# --- Test Configuration ---
NUM_PROVIDERS=5       # How many providers will create inventory
NUM_TRAINS_PER=10      # How many trains each provider will create
NUM_SCHEDULES_PER=10   # How many schedules per train
NUM_BOOKINGS=250     # The total number of booking attempts to simulate
CONCURRENT_USERS=10  # How many booking requests to run in parallel at a time

# --- Color Codes ---
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

# --- 1. Prepare Environment ---
printf "${BLUE}=== LOAD TEST INITIALIZING ===${NC}\n"
printf "Clearing old logs and inventory...\n"
rm -f "$(dirname "$0")/successes.log" "$(dirname "$0")/failures.log" "$(dirname "$0")/inventory.txt"
touch "$(dirname "$0")/successes.log" "$(dirname "$0")/failures.log" "$(dirname "$0")/inventory.txt"

# --- 2. Phase 1: Seed Inventory ---
printf "\n${YELLOW}--- Phase 1: Seeding Inventory ---${NC}\n"
printf "Simulating $NUM_PROVIDERS providers, each creating $NUM_TRAINS_PER trains with $NUM_SCHEDULES_PER schedules...\n"

for i in $(seq 1 $NUM_PROVIDERS); do
    # Use a random ID for the provider to avoid conflicts between runs
    RANDOM_PROVIDER_ID=$((RANDOM % 1000 + 1))
    "$(dirname "$0")/setup_inventory.sh" $RANDOM_PROVIDER_ID $NUM_TRAINS_PER $NUM_SCHEDULES_PER &
done

wait # Wait for all provider scripts to finish
INVENTORY_COUNT=$(wc -l < "$(dirname "$0")/inventory.txt")
printf "${GREEN}✓ Inventory seeding complete. $INVENTORY_COUNT schedules created.${NC}\n"

# --- 3. Phase 2: Run Booking Load ---
printf "\n${YELLOW}--- Phase 2: Simulating $NUM_BOOKINGS Booking Attempts ---${NC}\n"
printf "Simulating with a concurrency level of $CONCURRENT_USERS users...\n"
START_TIME=$SECONDS

for i in $(seq 1 $NUM_BOOKINGS); do
    # Use a random ID for the buyer to avoid conflicts between runs
    RANDOM_BUYER_ID=$((RANDOM % 10000 + 1))
    "$(dirname "$0")/simulate_booking.sh" $RANDOM_BUYER_ID &

    # A simple concurrency control: wait for a batch of users to finish before starting the next
    if (( $i % $CONCURRENT_USERS == 0 )); then
        printf "  - Launched batch of $CONCURRENT_USERS users. Waiting for completion...\n"
        wait
    fi
done

wait # Wait for the final batch of users to finish
ELAPSED_TIME=$(($SECONDS - $START_TIME))
printf "${GREEN}✓ All booking simulations complete.${NC}\n"

# --- 4. Phase 3: Generate Report ---
printf "\n${BLUE}=== LOAD TEST REPORT ===${NC}\n"
SUCCESS_COUNT=$(wc -l < "$(dirname "$0")/successes.log")
FAIL_COUNT=$(wc -l < "$(dirname "$0")/failures.log")
TOTAL_ATTEMPTS=$((SUCCESS_COUNT + FAIL_COUNT))
SUCCESS_RATE=$(awk "BEGIN {printf \"%.2f\", $SUCCESS_COUNT/$TOTAL_ATTEMPTS*100}")

printf "Total Booking Attempts: ${YELLOW}$TOTAL_ATTEMPTS${NC}\n"
printf "Successful Bookings:  ${GREEN}$SUCCESS_COUNT${NC}\n"
printf "Failed Bookings:        ${RED}$FAIL_COUNT${NC}\n"
printf "Success Rate:         ${GREEN}$SUCCESS_RATE%%${NC}\n"
printf "Total Time Elapsed:     ${YELLOW}${ELAPSED_TIME} seconds${NC}\n"
if [ $ELAPSED_TIME -gt 0 ]; then
    BPS=$(awk "BEGIN {printf \"%.2f\", $TOTAL_ATTEMPTS/$ELAPSED_TIME}")
    printf "Bookings Per Second (avg): ${YELLOW}$BPS${NC}\n"
fi

if [ $FAIL_COUNT -gt 0 ]; then
    printf "\n${RED}--- Review Failures (last 5) ---${NC}\n"
    tail -n 5 "$(dirname "$0")/failures.log"
fi

printf "\n${GREEN}=== TEST COMPLETE ===${NC}\n"