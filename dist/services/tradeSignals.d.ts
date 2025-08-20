export interface TradeSignal {
    symbol: string;
    signal: 'BUY' | 'SELL' | 'HOLD';
    confidence: number;
    price: number;
    timestamp: number;
    reason: string;
    stopLoss?: number;
    takeProfit?: number;
    riskReward?: number;
    timeframe: string;
    technicalIndicators: TechnicalIndicatorResults;
}
export interface TechnicalIndicatorResults {
    rsi: number;
    macd: {
        macd: number;
        signal: number;
        histogram: number;
    };
    movingAverages: {
        sma20: number;
        sma50: number;
        ema12: number;
        ema26: number;
    };
    bollinger: {
        upper: number;
        middle: number;
        lower: number;
    };
    volume: {
        current: number;
        average: number;
        ratio: number;
    };
}
export declare class TradeSignalGenerator {
    private marketDataService;
    private chartPatternAnalyzer;
    constructor();
    generateSignals(symbol: string, timeframes: string[], riskLevel: string): Promise<TradeSignal[]>;
    private calculateTechnicalIndicators;
    private generateSignalFromAnalysis;
    private consolidateSignals;
    private calculateRSI;
    private calculateMACD;
    private calculateSMA;
    private calculateEMA;
    private calculateBollingerBands;
    private calculateATR;
    private getMinConfidenceThreshold;
    private getRiskMultiplier;
    private getTimeframeWeight;
}
//# sourceMappingURL=tradeSignals.d.ts.map