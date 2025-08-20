export interface ApiConfig {
    alphaVantage: {
        apiKey: string;
        baseUrl: string;
        rateLimit: {
            requestsPerMinute: number;
            requestsPerDay: number;
        };
    };
    binance: {
        baseUrl: string;
        rateLimit: {
            requestsPerMinute: number;
            requestsPerSecond: number;
        };
    };
    yahooFinance: {
        baseUrl: string;
        rateLimit: {
            requestsPerMinute: number;
        };
    };
}
export interface TradingConfig {
    defaultTimeframes: string[];
    maxCandlesPerRequest: number;
    patternAnalysis: {
        pivotLookback: number;
        minPatternConfidence: number;
        supportedPatterns: string[];
    };
    technicalIndicators: {
        rsi: {
            period: number;
            overbought: number;
            oversold: number;
        };
        macd: {
            fastPeriod: number;
            slowPeriod: number;
            signalPeriod: number;
        };
        bollinger: {
            period: number;
            standardDeviations: number;
        };
        movingAverages: {
            sma: number[];
            ema: number[];
        };
    };
    riskManagement: {
        conservative: RiskProfile;
        moderate: RiskProfile;
        aggressive: RiskProfile;
    };
}
export interface RiskProfile {
    minConfidence: number;
    stopLossATRMultiplier: number;
    takeProfitATRMultiplier: number;
    maxSignalsPerSymbol: number;
}
export interface LoggingConfig {
    level: string;
    enableFileLogging: boolean;
    logDirectory: string;
}
export interface ServerConfig {
    name: string;
    version: string;
    maxConcurrentRequests: number;
    requestTimeout: number;
}
export interface Config {
    api: ApiConfig;
    trading: TradingConfig;
    logging: LoggingConfig;
    server: ServerConfig;
}
declare class ConfigManager {
    private config;
    private static instance;
    private constructor();
    static getInstance(): ConfigManager;
    private loadConfiguration;
    private validateConfiguration;
    getConfig(): Config;
    getApiConfig(): ApiConfig;
    getTradingConfig(): TradingConfig;
    getLoggingConfig(): LoggingConfig;
    getServerConfig(): ServerConfig;
    getRiskProfile(riskLevel: string): RiskProfile;
    isDevelopment(): boolean;
    isProduction(): boolean;
    getPort(): number;
}
export declare const configManager: ConfigManager;
export declare const config: Config;
export {};
//# sourceMappingURL=index.d.ts.map