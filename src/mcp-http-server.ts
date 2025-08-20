import express from 'express';
import cors from 'cors';
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from "@modelcontextprotocol/sdk/types.js";
import { MarketDataService } from './services/marketData.js';
import { ChartPatternAnalyzer } from './services/chartPatterns.js';
import { TradeSignalGenerator } from './services/tradeSignals.js';
import { logger } from './utils/logger.js';
import { configManager } from './config/index.js';

const app = express();
const port = configManager.getPort();

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-requested-with'],
  credentials: false
}));
app.use(express.json());

// Services
const marketDataService = new MarketDataService();
const chartPatternAnalyzer = new ChartPatternAnalyzer();
const tradeSignalGenerator = new TradeSignalGenerator();

// Create MCP Server instance
const mcpServer = new Server(
  {
    name: "trading-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Setup MCP handlers
mcpServer.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "get_market_data",
        description: "Fetch real-time or historical market data for a symbol",
        inputSchema: {
          type: "object",
          properties: {
            symbol: {
              type: "string",
              description: "Trading symbol (e.g., AAPL, BTC-USD)",
            },
            timeframe: {
              type: "string",
              enum: ["1m", "5m", "15m", "30m", "1h", "4h", "1d"],
              description: "Timeframe for the data",
              default: "1h",
            },
            limit: {
              type: "number",
              description: "Number of candles to fetch",
              default: 100,
            },
          },
          required: ["symbol"],
        },
      },
      {
        name: "analyze_chart_patterns",
        description: "Analyze chart patterns in market data",
        inputSchema: {
          type: "object",
          properties: {
            symbol: {
              type: "string",
              description: "Trading symbol",
            },
            timeframe: {
              type: "string",
              enum: ["1m", "5m", "15m", "30m", "1h", "4h", "1d"],
              description: "Timeframe for analysis",
              default: "1h",
            },
            patterns: {
              type: "array",
              items: {
                type: "string",
                enum: ["support_resistance", "trend_lines", "triangles", "head_shoulders", "double_top_bottom"],
              },
              description: "Patterns to analyze",
              default: ["support_resistance", "trend_lines"],
            },
          },
          required: ["symbol"],
        },
      },
      {
        name: "generate_trade_signals",
        description: "Generate trading signals based on technical analysis",
        inputSchema: {
          type: "object",
          properties: {
            symbol: {
              type: "string",
              description: "Trading symbol",
            },
            timeframes: {
              type: "array",
              items: {
                type: "string",
                enum: ["1m", "5m", "15m", "30m", "1h", "4h", "1d"],
              },
              description: "Multiple timeframes for analysis",
              default: ["1h", "4h", "1d"],
            },
            risk_level: {
              type: "string",
              enum: ["conservative", "moderate", "aggressive"],
              description: "Risk tolerance level",
              default: "moderate",
            },
          },
          required: ["symbol"],
        },
      },
    ],
  };
});

mcpServer.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "get_market_data":
        return await handleGetMarketData(args);
      case "analyze_chart_patterns":
        return await handleAnalyzeChartPatterns(args);
      case "generate_trade_signals":
        return await handleGenerateTradeSignals(args);
      default:
        throw new McpError(
          ErrorCode.MethodNotFound,
          `Unknown tool: ${name}`
        );
    }
  } catch (error) {
    logger.error(`Error executing tool ${name}:`, error);
    if (error instanceof McpError) {
      throw error;
    }
    throw new McpError(
      ErrorCode.InternalError,
      `Error executing tool ${name}: ${error instanceof Error ? error.message : String(error)}`
    );
  }
});

// MCP tool handlers
async function handleGetMarketData(args: any) {
  const { symbol, timeframe = "1h", limit = 100 } = args;
  const data = await marketDataService.fetchMarketData(symbol, timeframe, limit);
  
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({
          symbol,
          timeframe,
          data_points: data.length,
          latest_price: data[data.length - 1]?.close || null,
          data: data.slice(-10),
        }, null, 2),
      },
    ],
  };
}

async function handleAnalyzeChartPatterns(args: any) {
  const { symbol, timeframe = "1h", patterns = ["support_resistance", "trend_lines"] } = args;
  
  const marketData = await marketDataService.fetchMarketData(symbol, timeframe, 200);
  const analysis = await chartPatternAnalyzer.analyzePatterns(marketData, patterns);
  
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({
          symbol,
          timeframe,
          patterns_analyzed: patterns,
          results: analysis,
        }, null, 2),
      },
    ],
  };
}

async function handleGenerateTradeSignals(args: any) {
  const { symbol, timeframes = ["1h", "4h", "1d"], risk_level = "moderate" } = args;
  
  const signals = await tradeSignalGenerator.generateSignals(symbol, timeframes, risk_level);
  
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({
          symbol,
          timeframes_analyzed: timeframes,
          risk_level,
          signals,
        }, null, 2),
      },
    ],
  };
}

// MCP-over-HTTP endpoints
app.post('/mcp/list_tools', async (req, res) => {
  try {
    logger.info('MCP list_tools request received');
    const response = await mcpServer.request(
      { method: 'tools/list', params: {} },
      { meta: {} }
    );
    res.json(response);
  } catch (error) {
    logger.error('Error in list_tools:', error);
    res.status(500).json({ 
      error: 'Failed to list tools',
      message: error instanceof Error ? error.message : String(error)
    });
  }
});

app.post('/mcp/call_tool', async (req, res) => {
  try {
    const { name, arguments: args } = req.body;
    logger.info(`MCP call_tool request: ${name}`, args);
    
    const response = await mcpServer.request(
      { 
        method: 'tools/call', 
        params: { name, arguments: args || {} }
      },
      { meta: {} }
    );
    res.json(response);
  } catch (error) {
    logger.error('Error in call_tool:', error);
    res.status(500).json({ 
      error: 'Failed to call tool',
      message: error instanceof Error ? error.message : String(error)
    });
  }
});

// MCP server info endpoint (required by Claude web connector)
app.get('/mcp/server_info', (req, res) => {
  logger.info('MCP server_info request received');
  res.json({
    name: "trading-mcp-server",
    version: "1.0.0",
    description: "MCP server for trading analysis with market data fetching and chart pattern recognition",
    capabilities: {
      tools: {}
    },
    endpoints: {
      list_tools: "/mcp/list_tools",
      call_tool: "/mcp/call_tool"
    }
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Root endpoint for testing
app.get('/', (req, res) => {
  res.json({
    name: 'Trading MCP Server',
    version: '1.0.0',
    status: 'running',
    mcp_endpoints: [
      'GET /mcp/server_info',
      'POST /mcp/list_tools',
      'POST /mcp/call_tool'
    ],
    message: 'MCP server ready for Claude web connector'
  });
});

// CORS preflight
app.options('*', (req, res) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-requested-with');
  res.sendStatus(200);
});

// Error handler
app.use((error: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled error:', error);
  res.status(500).json({ 
    error: 'Internal server error',
    message: error.message
  });
});

// Start server
app.listen(port, () => {
  logger.info(`Trading MCP-HTTP Server running on port ${port}`);
  logger.info(`MCP endpoints available at http://localhost:${port}/mcp/`);
  console.log(`🚀 Trading MCP Server running on http://localhost:${port}`);
  console.log(`📡 MCP endpoints ready for Claude web connector`);
  console.log(`🔗 Use your ngrok URL: https://your-ngrok-url.ngrok-free.app`);
});