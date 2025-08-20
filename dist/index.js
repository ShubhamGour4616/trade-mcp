import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ErrorCode, ListToolsRequestSchema, McpError, } from "@modelcontextprotocol/sdk/types.js";
import { MarketDataService } from "./services/marketData.js";
import { ChartPatternAnalyzer } from "./services/chartPatterns.js";
import { TradeSignalGenerator } from "./services/tradeSignals.js";
class TradingMCPServer {
    server;
    marketDataService;
    chartPatternAnalyzer;
    tradeSignalGenerator;
    constructor() {
        this.server = new Server({
            name: "trading-mcp-server",
            version: "1.0.0",
        }, {
            capabilities: {
                tools: {},
            },
        });
        this.marketDataService = new MarketDataService();
        this.chartPatternAnalyzer = new ChartPatternAnalyzer();
        this.tradeSignalGenerator = new TradeSignalGenerator();
        this.setupToolHandlers();
    }
    setupToolHandlers() {
        this.server.setRequestHandler(ListToolsRequestSchema, async () => {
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
        this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
            const { name, arguments: args } = request.params;
            try {
                switch (name) {
                    case "get_market_data":
                        return await this.handleGetMarketData(args);
                    case "analyze_chart_patterns":
                        return await this.handleAnalyzeChartPatterns(args);
                    case "generate_trade_signals":
                        return await this.handleGenerateTradeSignals(args);
                    default:
                        throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
                }
            }
            catch (error) {
                if (error instanceof McpError) {
                    throw error;
                }
                throw new McpError(ErrorCode.InternalError, `Error executing tool ${name}: ${error instanceof Error ? error.message : String(error)}`);
            }
        });
    }
    async handleGetMarketData(args) {
        const { symbol, timeframe = "1h", limit = 100 } = args;
        const data = await this.marketDataService.fetchMarketData(symbol, timeframe, limit);
        return {
            content: [
                {
                    type: "text",
                    text: JSON.stringify({
                        symbol,
                        timeframe,
                        data_points: data.length,
                        latest_price: data[data.length - 1]?.close || null,
                        data: data.slice(-10), // Show last 10 candles
                    }, null, 2),
                },
            ],
        };
    }
    async handleAnalyzeChartPatterns(args) {
        const { symbol, timeframe = "1h", patterns = ["support_resistance", "trend_lines"] } = args;
        const marketData = await this.marketDataService.fetchMarketData(symbol, timeframe, 200);
        const analysis = await this.chartPatternAnalyzer.analyzePatterns(marketData, patterns);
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
    async handleGenerateTradeSignals(args) {
        const { symbol, timeframes = ["1h", "4h", "1d"], risk_level = "moderate" } = args;
        const signals = await this.tradeSignalGenerator.generateSignals(symbol, timeframes, risk_level);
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
    async run() {
        const transport = new StdioServerTransport();
        await this.server.connect(transport);
        console.error("Trading MCP Server running on stdio");
    }
}
const server = new TradingMCPServer();
server.run().catch(console.error);
//# sourceMappingURL=index.js.map