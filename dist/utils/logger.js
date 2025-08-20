export var LogLevel;
(function (LogLevel) {
    LogLevel[LogLevel["ERROR"] = 0] = "ERROR";
    LogLevel[LogLevel["WARN"] = 1] = "WARN";
    LogLevel[LogLevel["INFO"] = 2] = "INFO";
    LogLevel[LogLevel["DEBUG"] = 3] = "DEBUG";
})(LogLevel || (LogLevel = {}));
export class Logger {
    static instance;
    logLevel;
    constructor() {
        this.logLevel = this.parseLogLevel(process.env.LOG_LEVEL || 'INFO');
    }
    static getInstance() {
        if (!Logger.instance) {
            Logger.instance = new Logger();
        }
        return Logger.instance;
    }
    parseLogLevel(level) {
        switch (level.toUpperCase()) {
            case 'ERROR':
                return LogLevel.ERROR;
            case 'WARN':
                return LogLevel.WARN;
            case 'INFO':
                return LogLevel.INFO;
            case 'DEBUG':
                return LogLevel.DEBUG;
            default:
                return LogLevel.INFO;
        }
    }
    log(level, message, data) {
        if (level <= this.logLevel) {
            const timestamp = new Date().toISOString();
            const levelName = LogLevel[level];
            const logMessage = `[${timestamp}] ${levelName}: ${message}`;
            if (data) {
                console.error(`${logMessage}`, JSON.stringify(data, null, 2));
            }
            else {
                console.error(logMessage);
            }
        }
    }
    error(message, data) {
        this.log(LogLevel.ERROR, message, data);
    }
    warn(message, data) {
        this.log(LogLevel.WARN, message, data);
    }
    info(message, data) {
        this.log(LogLevel.INFO, message, data);
    }
    debug(message, data) {
        this.log(LogLevel.DEBUG, message, data);
    }
}
export const logger = Logger.getInstance();
//# sourceMappingURL=logger.js.map