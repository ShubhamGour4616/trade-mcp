#!/bin/bash

echo "🚀 Starting Trading MCP Server with ngrok for Claude Web Connector..."

# Start the MCP-HTTP server in background
echo "Starting MCP-HTTP server on port 3000..."
npm run mcp-http &
SERVER_PID=$!

# Wait for server to start
sleep 5

# Start ngrok
echo "Starting ngrok tunnel..."
echo "🌐 Your server will be available at the ngrok URL shown below:"
echo "📋 Copy the HTTPS URL and use it in Claude web connector"
echo "🔗 MCP endpoints will be available at: https://your-ngrok-url.ngrok-free.app/mcp/"
echo ""

ngrok http 3000

# Cleanup on exit
trap "kill $SERVER_PID" EXIT