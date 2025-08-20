import { MarketDataService } from './marketData.js';
import { ChartPatternAnalyzer } from './chartPatterns.js';
export class TradeSignalGenerator {
    marketDataService;
    chartPatternAnalyzer;
    constructor() {
        this.marketDataService = new MarketDataService();
        this.chartPatternAnalyzer = new ChartPatternAnalyzer();
    }
    async generateSignals(symbol, timeframes, riskLevel) {
        const signals = [];
        for (const timeframe of timeframes) {
            try {
                const candles = await this.marketDataService.fetchMarketData(symbol, timeframe, 200);
                if (candles.length < 50) {
                    console.warn(`Insufficient data for ${symbol} on ${timeframe} timeframe`);
                    continue;
                }
                const technicalIndicators = this.calculateTechnicalIndicators(candles);
                const patternAnalysis = await this.chartPatternAnalyzer.analyzePatterns(candles, [
                    'support_resistance',
                    'trend_lines',
                    'triangles',
                    'head_shoulders',
                    'double_top_bottom'
                ]);
                const signal = this.generateSignalFromAnalysis(symbol, timeframe, candles, technicalIndicators, patternAnalysis, riskLevel);
                if (signal && signal.confidence > this.getMinConfidenceThreshold(riskLevel)) {
                    signals.push(signal);
                }
            }
            catch (error) {
                console.error(`Error generating signal for ${symbol} on ${timeframe}:`, error);
            }
        }
        return this.consolidateSignals(signals, riskLevel);
    }
    calculateTechnicalIndicators(candles) {
        const closes = candles.map(c => c.close);
        const highs = candles.map(c => c.high);
        const lows = candles.map(c => c.low);
        const volumes = candles.map(c => c.volume);
        return {
            rsi: this.calculateRSI(closes, 14),
            macd: this.calculateMACD(closes, 12, 26, 9),
            movingAverages: {
                sma20: this.calculateSMA(closes, 20),
                sma50: this.calculateSMA(closes, 50),
                ema12: this.calculateEMA(closes, 12),
                ema26: this.calculateEMA(closes, 26)
            },
            bollinger: this.calculateBollingerBands(closes, 20, 2),
            volume: {
                current: volumes[volumes.length - 1] || 0,
                average: this.calculateSMA(volumes, 20),
                ratio: volumes.length > 1 ? volumes[volumes.length - 1] / this.calculateSMA(volumes, 20) : 1
            }
        };
    }
    generateSignalFromAnalysis(symbol, timeframe, candles, technicalIndicators, patternAnalysis, riskLevel) {
        const currentPrice = candles[candles.length - 1].close;
        const timestamp = candles[candles.length - 1].timestamp;
        let bullishSignals = 0;
        let bearishSignals = 0;
        let reasons = [];
        let confidence = 0;
        // Technical indicator analysis
        const { rsi, macd, movingAverages, bollinger, volume } = technicalIndicators;
        // RSI signals
        if (rsi < 30) {
            bullishSignals++;
            reasons.push(`RSI oversold (${rsi.toFixed(1)})`);
        }
        else if (rsi > 70) {
            bearishSignals++;
            reasons.push(`RSI overbought (${rsi.toFixed(1)})`);
        }
        // MACD signals
        if (macd.macd > macd.signal && macd.histogram > 0) {
            bullishSignals++;
            reasons.push('MACD bullish crossover');
        }
        else if (macd.macd < macd.signal && macd.histogram < 0) {
            bearishSignals++;
            reasons.push('MACD bearish crossover');
        }
        // Moving average signals
        if (currentPrice > movingAverages.sma20 && movingAverages.sma20 > movingAverages.sma50) {
            bullishSignals++;
            reasons.push('Price above rising moving averages');
        }
        else if (currentPrice < movingAverages.sma20 && movingAverages.sma20 < movingAverages.sma50) {
            bearishSignals++;
            reasons.push('Price below falling moving averages');
        }
        // Bollinger Band signals
        if (currentPrice < bollinger.lower) {
            bullishSignals++;
            reasons.push('Price below lower Bollinger Band');
        }
        else if (currentPrice > bollinger.upper) {
            bearishSignals++;
            reasons.push('Price above upper Bollinger Band');
        }
        // Volume confirmation
        if (volume.ratio > 1.5) {
            confidence += 0.2;
            reasons.push('High volume confirmation');
        }
        // Pattern analysis
        for (const pattern of patternAnalysis) {
            if (pattern.confidence > 0.6) {
                confidence += pattern.confidence * 0.3;
                if (pattern.signals.some(s => s.includes('bullish'))) {
                    bullishSignals++;
                    reasons.push(`${pattern.pattern}: ${pattern.signals.join(', ')}`);
                }
                else if (pattern.signals.some(s => s.includes('bearish'))) {
                    bearishSignals++;
                    reasons.push(`${pattern.pattern}: ${pattern.signals.join(', ')}`);
                }
            }
        }
        // Determine signal direction
        let signal = 'HOLD';
        const signalStrength = Math.abs(bullishSignals - bearishSignals);
        const totalSignals = bullishSignals + bearishSignals;
        if (totalSignals === 0)
            return null;
        confidence += signalStrength / totalSignals;
        confidence = Math.min(confidence, 1);
        if (bullishSignals > bearishSignals && signalStrength >= 2) {
            signal = 'BUY';
        }
        else if (bearishSignals > bullishSignals && signalStrength >= 2) {
            signal = 'SELL';
        }
        if (signal === 'HOLD')
            return null;
        // Calculate stop loss and take profit based on risk level and ATR
        const atr = this.calculateATR(candles.slice(-14));
        const riskMultiplier = this.getRiskMultiplier(riskLevel);
        let stopLoss;
        let takeProfit;
        let riskReward;
        if (signal === 'BUY') {
            stopLoss = currentPrice - (atr * riskMultiplier);
            takeProfit = currentPrice + (atr * riskMultiplier * 2);
            riskReward = 2;
        }
        else {
            stopLoss = currentPrice + (atr * riskMultiplier);
            takeProfit = currentPrice - (atr * riskMultiplier * 2);
            riskReward = 2;
        }
        return {
            symbol,
            signal,
            confidence,
            price: currentPrice,
            timestamp,
            reason: reasons.join('; '),
            stopLoss,
            takeProfit,
            riskReward,
            timeframe,
            technicalIndicators
        };
    }
    consolidateSignals(signals, riskLevel) {
        if (signals.length === 0)
            return signals;
        // Group signals by symbol and direction
        const signalGroups = {};
        for (const signal of signals) {
            const key = `${signal.symbol}_${signal.signal}`;
            if (!signalGroups[key]) {
                signalGroups[key] = [];
            }
            signalGroups[key].push(signal);
        }
        const consolidatedSignals = [];
        for (const [key, groupSignals] of Object.entries(signalGroups)) {
            if (groupSignals.length === 1) {
                consolidatedSignals.push(groupSignals[0]);
            }
            else {
                // Create consolidated signal from multiple timeframes
                const weightedConfidence = groupSignals.reduce((sum, s, index) => {
                    const weight = this.getTimeframeWeight(s.timeframe);
                    return sum + (s.confidence * weight);
                }, 0) / groupSignals.reduce((sum, s) => sum + this.getTimeframeWeight(s.timeframe), 0);
                const primarySignal = groupSignals.find(s => s.timeframe === '1d') ||
                    groupSignals.find(s => s.timeframe === '4h') ||
                    groupSignals[0];
                const consolidatedReasons = groupSignals.map(s => `${s.timeframe}: ${s.reason}`);
                consolidatedSignals.push({
                    ...primarySignal,
                    confidence: weightedConfidence,
                    reason: consolidatedReasons.join(' | '),
                    timeframe: groupSignals.map(s => s.timeframe).join(', ')
                });
            }
        }
        // Sort by confidence and return top signals based on risk level
        consolidatedSignals.sort((a, b) => b.confidence - a.confidence);
        const maxSignals = riskLevel === 'conservative' ? 3 : riskLevel === 'moderate' ? 5 : 8;
        return consolidatedSignals.slice(0, maxSignals);
    }
    // Technical indicator calculation methods
    calculateRSI(prices, period) {
        if (prices.length < period + 1)
            return 50;
        let gains = 0;
        let losses = 0;
        for (let i = prices.length - period; i < prices.length; i++) {
            const change = prices[i] - prices[i - 1];
            if (change > 0) {
                gains += change;
            }
            else {
                losses += Math.abs(change);
            }
        }
        const avgGain = gains / period;
        const avgLoss = losses / period;
        if (avgLoss === 0)
            return 100;
        const rs = avgGain / avgLoss;
        return 100 - (100 / (1 + rs));
    }
    calculateMACD(prices, fastPeriod, slowPeriod, signalPeriod) {
        const fastEMA = this.calculateEMA(prices, fastPeriod);
        const slowEMA = this.calculateEMA(prices, slowPeriod);
        const macd = fastEMA - slowEMA;
        // For simplicity, using a basic signal line calculation
        const macdLine = [macd];
        const signal = this.calculateEMA(macdLine, signalPeriod);
        return {
            macd,
            signal,
            histogram: macd - signal
        };
    }
    calculateSMA(prices, period) {
        if (prices.length < period)
            return prices[prices.length - 1] || 0;
        const relevantPrices = prices.slice(-period);
        return relevantPrices.reduce((sum, price) => sum + price, 0) / period;
    }
    calculateEMA(prices, period) {
        if (prices.length === 0)
            return 0;
        if (prices.length === 1)
            return prices[0];
        const k = 2 / (period + 1);
        let ema = prices[0];
        for (let i = 1; i < prices.length; i++) {
            ema = (prices[i] * k) + (ema * (1 - k));
        }
        return ema;
    }
    calculateBollingerBands(prices, period, stdDev) {
        const sma = this.calculateSMA(prices, period);
        const relevantPrices = prices.slice(-period);
        const variance = relevantPrices.reduce((sum, price) => sum + Math.pow(price - sma, 2), 0) / period;
        const standardDeviation = Math.sqrt(variance);
        return {
            upper: sma + (standardDeviation * stdDev),
            middle: sma,
            lower: sma - (standardDeviation * stdDev)
        };
    }
    calculateATR(candles) {
        if (candles.length < 2)
            return 0;
        let sum = 0;
        for (let i = 1; i < candles.length; i++) {
            const tr1 = candles[i].high - candles[i].low;
            const tr2 = Math.abs(candles[i].high - candles[i - 1].close);
            const tr3 = Math.abs(candles[i].low - candles[i - 1].close);
            sum += Math.max(tr1, tr2, tr3);
        }
        return sum / (candles.length - 1);
    }
    getMinConfidenceThreshold(riskLevel) {
        switch (riskLevel) {
            case 'conservative':
                return 0.7;
            case 'moderate':
                return 0.5;
            case 'aggressive':
                return 0.3;
            default:
                return 0.5;
        }
    }
    getRiskMultiplier(riskLevel) {
        switch (riskLevel) {
            case 'conservative':
                return 1.0;
            case 'moderate':
                return 1.5;
            case 'aggressive':
                return 2.0;
            default:
                return 1.5;
        }
    }
    getTimeframeWeight(timeframe) {
        const weights = {
            '1m': 0.1,
            '5m': 0.2,
            '15m': 0.3,
            '30m': 0.4,
            '1h': 0.6,
            '4h': 0.8,
            '1d': 1.0
        };
        return weights[timeframe] || 0.5;
    }
}
//# sourceMappingURL=tradeSignals.js.map