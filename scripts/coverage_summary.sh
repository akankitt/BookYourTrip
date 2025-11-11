#!/bin/bash

# Script to generate a comprehensive coverage summary report

echo "📊 Generating Coverage Summary Report..."
echo "========================================"
echo ""

# Get the script's directory and project root
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )"
PROJECT_ROOT="$( cd "$SCRIPT_DIR/.." &> /dev/null && pwd )"

# Create a temporary file to store results
TEMP_FILE=$(mktemp)

echo "SERVICE,STATEMENTS,BRANCHES,FUNCTIONS,LINES" > "$TEMP_FILE"

# Run tests for each service and extract coverage
services=("booking" "auth" "user" "provider" "search" "pricing" "agent")

for service in "${services[@]}"; do
    echo "📦 Running tests for $service..."
    
    cd "$PROJECT_ROOT/services/$service" 2>/dev/null || continue
    
    # Run tests with text-summary reporter
    coverage_output=$(npm test -- --coverage --coverageReporters=json-summary --silent 2>&1)
    
    # Check if coverage-summary.json exists
    if [ -f "coverage/coverage-summary.json" ]; then
        # Parse the JSON using Python
        result=$(python3 -c "
import json
try:
    with open('coverage/coverage-summary.json', 'r') as f:
        data = json.load(f)
        total = data['total']
        print(f\"$service,{total['statements']['pct']:.2f},{total['branches']['pct']:.2f},{total['functions']['pct']:.2f},{total['lines']['pct']:.2f}\")
except Exception as e:
    print(f\"$service,Error,Error,Error,Error\")
" 2>/dev/null)
        echo "$result" >> "$TEMP_FILE"
    else
        echo "$service,N/A,N/A,N/A,N/A" >> "$TEMP_FILE"
    fi
    
    cd - > /dev/null
done

echo ""
echo "========================================"
echo "📊 Coverage Summary Report"
echo "========================================"
echo ""

# Print the results in a formatted table
column -t -s',' "$TEMP_FILE"

echo ""
echo "========================================"
echo ""

# Calculate averages (excluding N/A and Error)
python3 -c "
import sys

data = []
with open('$TEMP_FILE', 'r') as f:
    lines = f.readlines()[1:]  # Skip header
    for line in lines:
        parts = line.strip().split(',')
        if len(parts) == 5 and parts[1] not in ['N/A', 'Error']:
            try:
                data.append({
                    'service': parts[0],
                    'statements': float(parts[1]),
                    'branches': float(parts[2]),
                    'functions': float(parts[3]),
                    'lines': float(parts[4])
                })
            except ValueError:
                pass

if data:
    avg_stmts = sum(d['statements'] for d in data) / len(data)
    avg_branches = sum(d['branches'] for d in data) / len(data)
    avg_funcs = sum(d['functions'] for d in data) / len(data)
    avg_lines = sum(d['lines'] for d in data) / len(data)
    
    print('📈 Overall Averages:')
    print(f'   Statements: {avg_stmts:.2f}%')
    print(f'   Branches:   {avg_branches:.2f}%')
    print(f'   Functions:  {avg_funcs:.2f}%')
    print(f'   Lines:      {avg_lines:.2f}%')
    print()
    
    # Check if target is met
    target = 80.0
    if avg_stmts >= target and avg_branches >= target and avg_funcs >= target and avg_lines >= target:
        print('✅ Target coverage of 80% ACHIEVED!')
    elif avg_stmts >= 70 or avg_lines >= 70:
        print('⚠️  Coverage is good but below 80% target')
        print(f'   Need to improve by ~{target - min(avg_stmts, avg_lines):.1f}%')
    else:
        print('❌ Coverage is below target')
        print(f'   Need to improve by ~{target - min(avg_stmts, avg_lines):.1f}%')
else:
    print('No valid coverage data found')
"

# Cleanup
rm "$TEMP_FILE"

echo ""
echo "📁 Detailed coverage reports available at:"
for service in "booking" "auth" "user" "provider" "search" "pricing" "payment" "agent"; do
    if [ -d "$PROJECT_ROOT/services/$service/coverage" ]; then
        echo "   services/$service/coverage/index.html"
    fi
done
echo ""
