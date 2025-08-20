import express from 'express';
import cors from 'cors';
import { MarketDataService } from './services/marketData.js';
import { ChartPatternAnalyzer } from './services/chartPatterns.js';
import { TradeSignalGenerator } from './services/tradeSignals.js';
import { logger } from './utils/logger.js';
import { configManager } from './config/index.js';

const app = express();
const port = configManager.getPort();

// Middleware
app.use(cors());
app.use(express.json());

// Services
const marketDataService = new MarketDataService();
const chartPatternAnalyzer = new ChartPatternAnalyzer();
const tradeSignalGenerator = new TradeSignalGenerator();

// Routes
app.get('/', (req, res) => {
  res.json({
    name: 'Trading MCP Server',
    version: '1.0.0',
    status: 'running',
    endpoints: [
      'GET /market-data/:symbol',
      'GET /patterns/:symbol',
      'GET /signals/:symbol'
    ]
  });
});

// Get market data
app.get('/market-data/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const { timeframe = '1h', limit = '100' } = req.query;
    
    logger.info(`Fetching market data for ${symbol} on ${timeframe} timeframe`);
    
    const data = await marketDataService.fetchMarketData(
      symbol, 
      timeframe as string, 
      parseInt(limit as string)
    );
    
    res.json({
      symbol,
      timeframe,
      data_points: data.length,
      latest_price: data[data.length - 1]?.close || null,
      data: data.slice(-10) // Last 10 candles
    });
  } catch (error) {
    logger.error('Error fetching market data:', error);
    res.status(500).json({ 
      error: 'Failed to fetch market data',
      message: error instanceof Error ? error.message : String(error)
    });
  }
});

// Analyze chart patterns
app.get('/patterns/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const { 
      timeframe = '1h', 
      patterns = 'support_resistance,trend_lines' 
    } = req.query;
    
    logger.info(`Analyzing patterns for ${symbol} on ${timeframe} timeframe`);
    
    const marketData = await marketDataService.fetchMarketData(symbol, timeframe as string, 200);
    const patternList = (patterns as string).split(',');
    const analysis = await chartPatternAnalyzer.analyzePatterns(marketData, patternList);
    
    res.json({
      symbol,
      timeframe,
      patterns_analyzed: patternList,
      results: analysis
    });
  } catch (error) {
    logger.error('Error analyzing patterns:', error);
    res.status(500).json({ 
      error: 'Failed to analyze patterns',
      message: error instanceof Error ? error.message : String(error)
    });
  }
});

// Generate trading signals
app.get('/signals/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const { 
      timeframes = '1h,4h,1d', 
      risk_level = 'moderate' 
    } = req.query;
    
    logger.info(`Generating signals for ${symbol} with ${risk_level} risk level`);
    
    const timeframeList = (timeframes as string).split(',');
    const signals = await tradeSignalGenerator.generateSignals(
      symbol, 
      timeframeList, 
      risk_level as string
    );
    
    res.json({
      symbol,
      timeframes_analyzed: timeframeList,
      risk_level,
      signals
    });
  } catch (error) {
    logger.error('Error generating signals:', error);
    res.status(500).json({ 
      error: 'Failed to generate signals',
      message: error instanceof Error ? error.message : String(error)
    });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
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
  logger.info(`Trading HTTP Server running on port ${port}`);
  logger.info(`Visit http://localhost:${port} to see available endpoints`);
  console.log(`🚀 Trading Server running on http://localhost:${port}`);
});