export class TradingServerError extends Error {
    code;
    statusCode;
    details;
    constructor(message, code, statusCode = 500, details) {
        super(message);
        this.code = code;
        this.statusCode = statusCode;
        this.details = details;
        this.name = 'TradingServerError';
    }
}
export class MarketDataError extends TradingServerError {
    constructor(message, details) {
        super(message, 'MARKET_DATA_ERROR', 503, details);
        this.name = 'MarketDataError';
    }
}
export class PatternAnalysisError extends TradingServerError {
    constructor(message, details) {
        super(message, 'PATTERN_ANALYSIS_ERROR', 500, details);
        this.name = 'PatternAnalysisError';
    }
}
export class SignalGenerationError extends TradingServerError {
    constructor(message, details) {
        super(message, 'SIGNAL_GENERATION_ERROR', 500, details);
        this.name = 'SignalGenerationError';
    }
}
export class ConfigurationError extends TradingServerError {
    constructor(message, details) {
        super(message, 'CONFIGURATION_ERROR', 400, details);
        this.name = 'ConfigurationError';
    }
}
export class APIQuotaExceededError extends TradingServerError {
    constructor(message = 'API quota exceeded', details) {
        super(message, 'API_QUOTA_EXCEEDED', 429, details);
        this.name = 'APIQuotaExceededError';
    }
}
export class InvalidSymbolError extends TradingServerError {
    constructor(symbol, details) {
        super(`Invalid or unsupported symbol: ${symbol}`, 'INVALID_SYMBOL', 400, details);
        this.name = 'InvalidSymbolError';
    }
}
export function isRetryableError(error) {
    if (error instanceof MarketDataError) {
        return true;
    }
    if (error instanceof APIQuotaExceededError) {
        return false; // Don't retry quota errors immediately
    }
    if (error.message.includes('timeout') || error.message.includes('network')) {
        return true;
    }
    return false;
}
export async function withRetry(fn, maxRetries = 3, baseDelay = 1000) {
    let lastError;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        }
        catch (error) {
            lastError = error;
            if (attempt === maxRetries || !isRetryableError(lastError)) {
                throw lastError;
            }
            const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
    throw lastError;
}
//# sourceMappingURL=errors.js.map