#!/bin/bash
echo "--- Starting dependency installation for all services and apps ---"

# List of all directories with a package.json
directories=(
    "apps/web-buyer"
    "apps/web-provider"
    "services/agent"
    "services/api-gateway"
    "services/auth"
    "services/booking"
    "services/payment"
    "services/pricing"
    "services/provider"
    "services/search"
    "services/user"
)

# Root directory install for concurrently
echo "Installing root dependencies..."
npm install

# Loop through each directory
for dir in "${directories[@]}"; do
    if [ -d "$dir" ]; then
        echo ""
        echo "--- Installing dependencies in: $dir ---"
        (cd "$dir" && npm install)
    else
        echo "Warning: Directory $dir not found. Skipping."
    fi
done

echo ""
echo "--- All installations complete! ---"