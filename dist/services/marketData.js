import axios from 'axios';
export class MarketDataService {
    apiKey;
    baseUrl;
    constructor() {
        this.apiKey = process.env.ALPHA_VANTAGE_API_KEY || 'demo';
        this.baseUrl = 'https://www.alphavantage.co/query';
    }
    async fetchMarketData(symbol, timeframe, limit = 100) {
        try {
            // For demo purposes, we'll use Alpha Vantage API
            // You can also integrate with other APIs like Yahoo Finance, Binance, etc.
            const interval = this.convertTimeframeToInterval(timeframe);
            const response = await axios.get(this.baseUrl, {
                params: {
                    function: 'TIME_SERIES_INTRADAY',
                    symbol: symbol,
                    interval: interval,
                    apikey: this.apiKey,
                    outputsize: limit > 100 ? 'full' : 'compact'
                }
            });
            if (response.data['Error Message']) {
                throw new Error(`API Error: ${response.data['Error Message']}`);
            }
            if (response.data['Note']) {
                throw new Error('API call frequency exceeded. Please try again later.');
            }
            const timeSeriesKey = `Time Series (${interval})`;
            const timeSeries = response.data[timeSeriesKey];
            if (!timeSeries) {
                // Fallback to daily data if intraday is not available
                return this.fetchDailyData(symbol, limit);
            }
            const candles = [];
            const dates = Object.keys(timeSeries).sort().slice(-limit);
            for (const date of dates) {
                const data = timeSeries[date];
                candles.push({
                    timestamp: new Date(date).getTime(),
                    open: parseFloat(data['1. open']),
                    high: parseFloat(data['2. high']),
                    low: parseFloat(data['3. low']),
                    close: parseFloat(data['4. close']),
                    volume: parseInt(data['5. volume'])
                });
            }
            return candles;
        }
        catch (error) {
            console.error('Error fetching market data:', error);
            // Return mock data for demonstration
            return this.generateMockData(symbol, limit);
        }
    }
    async fetchDailyData(symbol, limit) {
        try {
            const response = await axios.get(this.baseUrl, {
                params: {
                    function: 'TIME_SERIES_DAILY',
                    symbol: symbol,
                    apikey: this.apiKey,
                    outputsize: limit > 100 ? 'full' : 'compact'
                }
            });
            const timeSeries = response.data['Time Series (Daily)'];
            if (!timeSeries) {
                throw new Error('No daily data available');
            }
            const candles = [];
            const dates = Object.keys(timeSeries).sort().slice(-limit);
            for (const date of dates) {
                const data = timeSeries[date];
                candles.push({
                    timestamp: new Date(date).getTime(),
                    open: parseFloat(data['1. open']),
                    high: parseFloat(data['2. high']),
                    low: parseFloat(data['3. low']),
                    close: parseFloat(data['4. close']),
                    volume: parseInt(data['5. volume'])
                });
            }
            return candles;
        }
        catch (error) {
            console.error('Error fetching daily data:', error);
            return this.generateMockData(symbol, limit);
        }
    }
    convertTimeframeToInterval(timeframe) {
        const mapping = {
            '1m': '1min',
            '5m': '5min',
            '15m': '15min',
            '30m': '30min',
            '1h': '60min',
            '4h': '60min', // Alpha Vantage doesn't support 4h, use 1h
            '1d': 'daily'
        };
        return mapping[timeframe] || '60min';
    }
    generateMockData(symbol, limit) {
        const candles = [];
        const basePrice = 100 + Math.random() * 400; // Random base price between 100-500
        const now = Date.now();
        const hourMs = 60 * 60 * 1000;
        for (let i = limit - 1; i >= 0; i--) {
            const timestamp = now - (i * hourMs);
            const open = basePrice + (Math.random() - 0.5) * 20;
            const volatility = Math.random() * 5;
            const high = open + Math.random() * volatility;
            const low = open - Math.random() * volatility;
            const close = low + Math.random() * (high - low);
            const volume = Math.floor(Math.random() * 1000000 + 100000);
            candles.push({
                timestamp,
                open: Math.round(open * 100) / 100,
                high: Math.round(high * 100) / 100,
                low: Math.round(low * 100) / 100,
                close: Math.round(close * 100) / 100,
                volume
            });
        }
        return candles;
    }
    async fetchCryptoData(symbol, timeframe, limit = 100) {
        try {
            // Example integration with a crypto API (like Binance)
            const interval = this.convertTimeframeToBinanceInterval(timeframe);
            const response = await axios.get('https://api.binance.com/api/v3/klines', {
                params: {
                    symbol: symbol.replace('-', ''),
                    interval: interval,
                    limit: limit
                }
            });
            return response.data.map((kline) => ({
                timestamp: kline[0],
                open: parseFloat(kline[1]),
                high: parseFloat(kline[2]),
                low: parseFloat(kline[3]),
                close: parseFloat(kline[4]),
                volume: parseFloat(kline[5])
            }));
        }
        catch (error) {
            console.error('Error fetching crypto data:', error);
            return this.generateMockData(symbol, limit);
        }
    }
    convertTimeframeToBinanceInterval(timeframe) {
        const mapping = {
            '1m': '1m',
            '5m': '5m',
            '15m': '15m',
            '30m': '30m',
            '1h': '1h',
            '4h': '4h',
            '1d': '1d'
        };
        return mapping[timeframe] || '1h';
    }
}
//# sourceMappingURL=marketData.js.map