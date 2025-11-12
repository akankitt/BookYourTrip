#!/bin/bash

# Script to run unit tests with coverage for all services
# This script installs Jest if needed and runs tests with coverage

set -e  # Exit on error

echo "🧪 Running Unit Tests with Coverage for All Services"
echo "===================================================="
echo ""

# Define services with unit tests
SERVICES=(
    "services/booking"
    "services/auth"
    "services/user"
    "services/provider"
    "services/search"
    "services/pricing"
    "services/agent"
)

# Function to install jest if not present
install_jest_if_needed() {
    local service=$1
    echo "📦 Checking Jest installation in $service..."
    
    cd "$service"
    
    # Check if jest is installed
    if ! npm list jest &> /dev/null; then
        echo "   Installing Jest and dependencies..."
        npm install --save-dev jest node-mocks-http @types/jest
    else
        echo "   ✓ Jest already installed"
    fi
    
    cd - > /dev/null
}

# Function to run tests with coverage for a service
run_service_tests() {
    local service=$1
    local service_name=$(basename "$service")
    
    echo ""
    echo "🧪 Running tests for: $service_name"
    echo "----------------------------------------"
    
    cd "$service"
    
    # Check if test files exist
    if ! find . -name "*.test.js" -type f | grep -q .; then
        echo "   ⚠️  No test files found, skipping..."
        cd - > /dev/null
        return
    fi
    
    # Run tests with coverage
    echo "   Running: npm test -- --coverage --collectCoverageFrom='**/*.js' --coveragePathIgnorePatterns='/node_modules/' --testMatch='**/*.test.js'"
    
    if npm test -- --coverage \
        --collectCoverageFrom='**/*.js' \
        --coveragePathIgnorePatterns='/node_modules/|coverage/' \
        --testMatch='**/*.test.js' \
        --coverageDirectory="coverage" \
        --coverageReporters=text \
        --coverageReporters=lcov \
        --coverageReporters=html \
        --verbose; then
        echo "   ✅ Tests passed for $service_name"
    else
        echo "   ❌ Tests failed for $service_name"
    fi
    
    cd - > /dev/null
}

# Main execution
main() {
    # Get the project root directory (parent of scripts/)
    local script_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
    local base_dir=$(cd "$script_dir/.." && pwd)
    
    echo "🏁 Starting test run from: $base_dir"
    echo ""
    
    # Change to project root
    cd "$base_dir"
    
    # Install Jest in all services if needed
    echo "📦 Installing Jest dependencies..."
    for service in "${SERVICES[@]}"; do
        if [ -d "$service" ]; then
            install_jest_if_needed "$service"
        fi
    done
    
    echo ""
    echo "🧪 Running tests with coverage..."
    echo ""
    
    # Run tests for each service
    for service in "${SERVICES[@]}"; do
        if [ -d "$service" ]; then
            run_service_tests "$service"
        else
            echo "⚠️  Service directory not found: $service"
        fi
    done
    
    echo ""
    echo "=================================================="
    echo "✅ Unit Test Coverage Complete!"
    echo "=================================================="
    echo ""
    echo "📊 Coverage reports generated in each service's coverage/ directory:"
    for service in "${SERVICES[@]}"; do
        if [ -d "$service/coverage" ]; then
            echo "   - $service/coverage/index.html"
        fi
    done
    echo ""
    echo "To view a coverage report, open the HTML file in your browser:"
    echo "   open services/booking/coverage/index.html"
}

# Run main function
main
