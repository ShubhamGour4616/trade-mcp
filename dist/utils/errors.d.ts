export declare class TradingServerError extends Error {
    code: string;
    statusCode: number;
    details?: any | undefined;
    constructor(message: string, code: string, statusCode?: number, details?: any | undefined);
}
export declare class MarketDataError extends TradingServerError {
    constructor(message: string, details?: any);
}
export declare class PatternAnalysisError extends TradingServerError {
    constructor(message: string, details?: any);
}
export declare class SignalGenerationError extends TradingServerError {
    constructor(message: string, details?: any);
}
export declare class ConfigurationError extends TradingServerError {
    constructor(message: string, details?: any);
}
export declare class APIQuotaExceededError extends TradingServerError {
    constructor(message?: string, details?: any);
}
export declare class InvalidSymbolError extends TradingServerError {
    constructor(symbol: string, details?: any);
}
export declare function isRetryableError(error: Error): boolean;
export declare function withRetry<T>(fn: () => Promise<T>, maxRetries?: number, baseDelay?: number): Promise<T>;
//# sourceMappingURL=errors.d.ts.map