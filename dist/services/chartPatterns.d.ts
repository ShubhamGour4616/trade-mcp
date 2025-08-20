import { Candle } from './marketData.js';
export interface PatternResult {
    pattern: string;
    confidence: number;
    description: string;
    signals: string[];
    levels?: number[];
}
export interface SupportResistanceLevel {
    level: number;
    strength: number;
    type: 'support' | 'resistance';
    touches: number;
}
export interface TrendLine {
    slope: number;
    intercept: number;
    strength: number;
    type: 'support' | 'resistance';
    points: Array<{
        x: number;
        y: number;
    }>;
}
export declare class ChartPatternAnalyzer {
    analyzePatterns(candles: Candle[], patterns: string[]): Promise<PatternResult[]>;
    private findSupportResistanceLevels;
    private findTrendLines;
    private findTrianglePatterns;
    private findHeadShouldersPattern;
    private findDoubleTopBottomPattern;
    private findPivotHighs;
    private findPivotLows;
    private calculateATR;
    private countTouches;
    private calculateTrendLine;
    private countTrendLineTouches;
    private calculateVariance;
    private calculateSlope;
}
//# sourceMappingURL=chartPatterns.d.ts.map