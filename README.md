# Trading MCP Server

A Model Context Protocol (MCP) server for trading analysis that fetches market data, analyzes chart patterns, and generates trading signals across multiple timeframes.

## Features

- **Real-time Market Data**: Fetch market data from multiple sources (Alpha Vantage, Binance, Yahoo Finance)
- **Chart Pattern Recognition**: Identify common trading patterns:
  - Support and resistance levels
  - Trend lines
  - Triangle patterns
  - Head and shoulders
  - Double top/bottom patterns
- **Technical Analysis**: Calculate and analyze:
  - RSI (Relative Strength Index)
  - MACD (Moving Average Convergence Divergence)
  - Moving averages (SMA/EMA)
  - Bollinger Bands
  - Volume analysis
- **Multi-timeframe Analysis**: Analyze across different timeframes (1m, 5m, 15m, 30m, 1h, 4h, 1d)
- **Risk Management**: Configurable risk profiles (conservative, moderate, aggressive)
- **Trade Signal Generation**: Generate buy/sell/hold signals with confidence levels

## Installation

1. **Clone and install dependencies**:
   ```bash
   git clone <repository-url>
   cd mcp-server
   npm install
   ```

2. **Set up environment variables**:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your API keys:
   ```
   ALPHA_VANTAGE_API_KEY=your_api_key_here
   LOG_LEVEL=INFO
   ```

3. **Build the project**:
   ```bash
   npm run build
   ```

4. **Run the server**:
   ```bash
   npm start
   # or for development
   npm run dev
   ```

## API Keys Setup

### Alpha Vantage (Required for stock data)
1. Visit [Alpha Vantage](https://www.alphavantage.co/support/#api-key)
2. Get your free API key
3. Add it to your `.env` file

### Binance (Optional - for cryptocurrency data)
- Public API endpoints don't require authentication
- For advanced features, get API keys from [Binance](https://www.binance.com/en/my/settings/api-management)

## Usage with MCP Client

The server provides three main tools:

### 1. Get Market Data
```typescript
{
  name: "get_market_data",
  arguments: {
    symbol: "AAPL",
    timeframe: "1h",
    limit: 100
  }
}
```

### 2. Analyze Chart Patterns
```typescript
{
  name: "analyze_chart_patterns",
  arguments: {
    symbol: "BTCUSD",
    timeframe: "4h",
    patterns: ["support_resistance", "trend_lines", "triangles"]
  }
}
```

### 3. Generate Trading Signals
```typescript
{
  name: "generate_trade_signals",
  arguments: {
    symbol: "EURUSD",
    timeframes: ["1h", "4h", "1d"],
    risk_level: "moderate"
  }
}
```

## Configuration

The server uses `config.json` for configuration. Key settings include:

- **API endpoints and rate limits**
- **Technical indicator parameters**
- **Risk management profiles**
- **Pattern analysis settings**

You can also use environment variables to override configuration values.

## Supported Symbols

- **Stocks**: AAPL, GOOGL, MSFT, TSLA, etc.
- **Forex**: EURUSD, GBPUSD, USDJPY, etc.
- **Cryptocurrencies**: BTCUSD, ETHUSD, ADAUSD, etc.

## Risk Levels

### Conservative
- High confidence threshold (0.7+)
- Smaller stop losses (1.0x ATR)
- Lower risk/reward ratios

### Moderate
- Medium confidence threshold (0.5+)
- Balanced stop losses (1.5x ATR)
- Standard risk/reward ratios

### Aggressive
- Lower confidence threshold (0.3+)
- Larger stop losses (2.0x ATR)
- Higher risk/reward ratios

## Pattern Recognition

The server identifies several technical patterns:

1. **Support/Resistance**: Key price levels where buying/selling pressure occurs
2. **Trend Lines**: Dynamic support/resistance levels following price trends
3. **Triangles**: Consolidation patterns indicating potential breakouts
4. **Head & Shoulders**: Reversal patterns signaling trend changes
5. **Double Top/Bottom**: Reversal patterns at key resistance/support levels

## Technical Indicators

- **RSI**: Measures momentum, identifies overbought/oversold conditions
- **MACD**: Shows relationship between moving averages, signals momentum changes
- **Moving Averages**: Trend-following indicators (SMA 20/50, EMA 12/26)
- **Bollinger Bands**: Volatility bands indicating potential reversal points
- **Volume**: Confirms price movements and pattern validity

## Error Handling

The server includes comprehensive error handling:
- API rate limit management
- Network timeout handling
- Invalid symbol detection
- Insufficient data warnings
- Graceful fallbacks to mock data for testing

## Logging

Configurable logging levels:
- ERROR: Critical errors only
- WARN: Warnings and errors
- INFO: General information (default)
- DEBUG: Detailed debugging information

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Run built version
npm start
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Disclaimer

This software is for educational and research purposes only. Trading involves substantial risk of loss and is not suitable for all investors. Always do your own research and consider seeking advice from a qualified financial advisor before making any trading decisions.