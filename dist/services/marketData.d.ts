export interface Candle {
    timestamp: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}
export declare class MarketDataService {
    private readonly apiKey;
    private readonly baseUrl;
    constructor();
    fetchMarketData(symbol: string, timeframe: string, limit?: number): Promise<Candle[]>;
    private fetchDailyData;
    private convertTimeframeToInterval;
    private generateMockData;
    fetchCryptoData(symbol: string, timeframe: string, limit?: number): Promise<Candle[]>;
    private convertTimeframeToBinanceInterval;
}
//# sourceMappingURL=marketData.d.ts.map