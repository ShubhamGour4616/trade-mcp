import { readFileSync } from 'fs';
import { join } from 'path';
import { ConfigurationError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
class ConfigManager {
    config;
    static instance;
    constructor() {
        this.loadConfiguration();
    }
    static getInstance() {
        if (!ConfigManager.instance) {
            ConfigManager.instance = new ConfigManager();
        }
        return ConfigManager.instance;
    }
    loadConfiguration() {
        try {
            const configPath = join(process.cwd(), 'config.json');
            const configFile = readFileSync(configPath, 'utf8');
            const fileConfig = JSON.parse(configFile);
            // Merge with environment variables
            this.config = {
                api: {
                    alphaVantage: {
                        ...fileConfig.api.alphaVantage,
                        apiKey: process.env.ALPHA_VANTAGE_API_KEY || fileConfig.api.alphaVantage.apiKey
                    },
                    binance: {
                        ...fileConfig.api.binance
                    },
                    yahooFinance: {
                        ...fileConfig.api.yahooFinance
                    }
                },
                trading: fileConfig.trading,
                logging: {
                    ...fileConfig.logging,
                    level: process.env.LOG_LEVEL || fileConfig.logging.level
                },
                server: fileConfig.server
            };
            this.validateConfiguration();
            logger.info('Configuration loaded successfully');
        }
        catch (error) {
            const message = `Failed to load configuration: ${error instanceof Error ? error.message : String(error)}`;
            logger.error(message);
            throw new ConfigurationError(message);
        }
    }
    validateConfiguration() {
        const errors = [];
        // Validate API configuration
        if (!this.config.api.alphaVantage.apiKey && this.config.api.alphaVantage.apiKey !== 'demo') {
            logger.warn('Alpha Vantage API key not provided. Using demo data.');
        }
        // Validate trading configuration
        if (!Array.isArray(this.config.trading.defaultTimeframes) || this.config.trading.defaultTimeframes.length === 0) {
            errors.push('Trading configuration must include at least one default timeframe');
        }
        if (this.config.trading.maxCandlesPerRequest < 50) {
            errors.push('Max candles per request should be at least 50 for proper analysis');
        }
        // Validate risk management profiles
        const riskProfiles = ['conservative', 'moderate', 'aggressive'];
        for (const profile of riskProfiles) {
            const riskConfig = this.config.trading.riskManagement[profile];
            if (!riskConfig) {
                errors.push(`Missing risk management configuration for ${profile} profile`);
                continue;
            }
            if (riskConfig.minConfidence < 0 || riskConfig.minConfidence > 1) {
                errors.push(`Invalid confidence threshold for ${profile} profile (must be between 0 and 1)`);
            }
            if (riskConfig.stopLossATRMultiplier <= 0 || riskConfig.takeProfitATRMultiplier <= 0) {
                errors.push(`Invalid ATR multipliers for ${profile} profile (must be positive)`);
            }
        }
        // Validate server configuration
        if (this.config.server.requestTimeout < 5000) {
            logger.warn('Request timeout is very low, consider increasing for better reliability');
        }
        if (errors.length > 0) {
            throw new ConfigurationError(`Configuration validation failed: ${errors.join(', ')}`);
        }
    }
    getConfig() {
        return this.config;
    }
    getApiConfig() {
        return this.config.api;
    }
    getTradingConfig() {
        return this.config.trading;
    }
    getLoggingConfig() {
        return this.config.logging;
    }
    getServerConfig() {
        return this.config.server;
    }
    getRiskProfile(riskLevel) {
        const profile = this.config.trading.riskManagement[riskLevel];
        if (!profile) {
            logger.warn(`Unknown risk level: ${riskLevel}, using moderate profile`);
            return this.config.trading.riskManagement.moderate;
        }
        return profile;
    }
    // Environment-specific getters
    isDevelopment() {
        return process.env.NODE_ENV === 'development';
    }
    isProduction() {
        return process.env.NODE_ENV === 'production';
    }
    getPort() {
        return parseInt(process.env.PORT || '3000', 10);
    }
}
export const configManager = ConfigManager.getInstance();
export const config = configManager.getConfig();
//# sourceMappingURL=index.js.map