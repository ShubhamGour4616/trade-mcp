export class ChartPatternAnalyzer {
    async analyzePatterns(candles, patterns) {
        const results = [];
        for (const pattern of patterns) {
            switch (pattern) {
                case 'support_resistance':
                    results.push(await this.findSupportResistanceLevels(candles));
                    break;
                case 'trend_lines':
                    results.push(await this.findTrendLines(candles));
                    break;
                case 'triangles':
                    results.push(await this.findTrianglePatterns(candles));
                    break;
                case 'head_shoulders':
                    results.push(await this.findHeadShouldersPattern(candles));
                    break;
                case 'double_top_bottom':
                    results.push(await this.findDoubleTopBottomPattern(candles));
                    break;
            }
        }
        return results.filter(result => result.confidence > 0.3);
    }
    async findSupportResistanceLevels(candles) {
        const levels = [];
        const pricePoints = candles.map(c => ({ high: c.high, low: c.low, close: c.close }));
        // Find potential support/resistance levels using pivot points
        const pivotHigh = this.findPivotHighs(candles, 5);
        const pivotLow = this.findPivotLows(candles, 5);
        // Group similar levels together
        const tolerance = this.calculateATR(candles.slice(-14)) * 0.5;
        for (const pivot of pivotHigh) {
            const level = candles[pivot].high;
            const touches = this.countTouches(candles, level, tolerance, 'resistance');
            if (touches >= 2) {
                levels.push({
                    level,
                    strength: touches / candles.length,
                    type: 'resistance',
                    touches
                });
            }
        }
        for (const pivot of pivotLow) {
            const level = candles[pivot].low;
            const touches = this.countTouches(candles, level, tolerance, 'support');
            if (touches >= 2) {
                levels.push({
                    level,
                    strength: touches / candles.length,
                    type: 'support',
                    touches
                });
            }
        }
        // Sort by strength and get the most significant levels
        levels.sort((a, b) => b.strength - a.strength);
        const significantLevels = levels.slice(0, 5);
        const currentPrice = candles[candles.length - 1].close;
        const nearestSupport = significantLevels.filter(l => l.type === 'support' && l.level < currentPrice)[0];
        const nearestResistance = significantLevels.filter(l => l.type === 'resistance' && l.level > currentPrice)[0];
        const signals = [];
        if (nearestSupport) {
            const distance = ((currentPrice - nearestSupport.level) / currentPrice) * 100;
            if (distance < 2) {
                signals.push(`Price near strong support at ${nearestSupport.level.toFixed(2)}`);
            }
        }
        if (nearestResistance) {
            const distance = ((nearestResistance.level - currentPrice) / currentPrice) * 100;
            if (distance < 2) {
                signals.push(`Price near strong resistance at ${nearestResistance.level.toFixed(2)}`);
            }
        }
        return {
            pattern: 'support_resistance',
            confidence: Math.min(significantLevels.length / 3, 1),
            description: `Found ${significantLevels.length} significant support/resistance levels`,
            signals,
            levels: significantLevels.map(l => l.level)
        };
    }
    async findTrendLines(candles) {
        const trendLines = [];
        const lookback = Math.min(50, candles.length);
        const recentCandles = candles.slice(-lookback);
        // Find uptrend lines (connecting lows)
        const lows = this.findPivotLows(recentCandles, 3);
        for (let i = 0; i < lows.length - 1; i++) {
            for (let j = i + 1; j < lows.length; j++) {
                const line = this.calculateTrendLine({ x: lows[i], y: recentCandles[lows[i]].low }, { x: lows[j], y: recentCandles[lows[j]].low });
                const touches = this.countTrendLineTouches(recentCandles, line, 'support');
                if (touches >= 2) {
                    trendLines.push({
                        ...line,
                        strength: touches / lookback,
                        type: 'support',
                        points: [
                            { x: lows[i], y: recentCandles[lows[i]].low },
                            { x: lows[j], y: recentCandles[lows[j]].low }
                        ]
                    });
                }
            }
        }
        // Find downtrend lines (connecting highs)
        const highs = this.findPivotHighs(recentCandles, 3);
        for (let i = 0; i < highs.length - 1; i++) {
            for (let j = i + 1; j < highs.length; j++) {
                const line = this.calculateTrendLine({ x: highs[i], y: recentCandles[highs[i]].high }, { x: highs[j], y: recentCandles[highs[j]].high });
                const touches = this.countTrendLineTouches(recentCandles, line, 'resistance');
                if (touches >= 2) {
                    trendLines.push({
                        ...line,
                        strength: touches / lookback,
                        type: 'resistance',
                        points: [
                            { x: highs[i], y: recentCandles[highs[i]].high },
                            { x: highs[j], y: recentCandles[highs[j]].high }
                        ]
                    });
                }
            }
        }
        trendLines.sort((a, b) => b.strength - a.strength);
        const strongestLines = trendLines.slice(0, 3);
        const signals = [];
        const currentPrice = candles[candles.length - 1].close;
        const currentIndex = candles.length - 1;
        for (const line of strongestLines) {
            const expectedPrice = line.slope * currentIndex + line.intercept;
            const distance = Math.abs(currentPrice - expectedPrice) / currentPrice * 100;
            if (distance < 1) {
                signals.push(`Price testing ${line.type} trend line at ${expectedPrice.toFixed(2)}`);
            }
        }
        return {
            pattern: 'trend_lines',
            confidence: Math.min(strongestLines.length / 2, 1),
            description: `Found ${strongestLines.length} significant trend lines`,
            signals
        };
    }
    async findTrianglePatterns(candles) {
        const signals = [];
        let confidence = 0;
        if (candles.length < 20) {
            return {
                pattern: 'triangles',
                confidence: 0,
                description: 'Insufficient data for triangle pattern analysis',
                signals: []
            };
        }
        const recentCandles = candles.slice(-30);
        const highs = this.findPivotHighs(recentCandles, 2);
        const lows = this.findPivotLows(recentCandles, 2);
        if (highs.length >= 2 && lows.length >= 2) {
            // Check for ascending triangle (horizontal resistance, rising support)
            const highPrices = highs.map(i => recentCandles[i].high);
            const lowPrices = lows.map(i => recentCandles[i].low);
            const highVariance = this.calculateVariance(highPrices);
            const lowTrend = this.calculateSlope(lows.map((idx, i) => ({ x: i, y: recentCandles[idx].low })));
            if (highVariance < 0.01 && lowTrend > 0) {
                confidence = 0.7;
                signals.push('Ascending triangle pattern detected - bullish breakout expected');
            }
            // Check for descending triangle (falling resistance, horizontal support)
            const lowVariance = this.calculateVariance(lowPrices);
            const highTrend = this.calculateSlope(highs.map((idx, i) => ({ x: i, y: recentCandles[idx].high })));
            if (lowVariance < 0.01 && highTrend < 0) {
                confidence = Math.max(confidence, 0.7);
                signals.push('Descending triangle pattern detected - bearish breakout expected');
            }
            // Check for symmetrical triangle (converging trend lines)
            if (Math.abs(lowTrend + highTrend) < 0.1 && lowTrend > 0 && highTrend < 0) {
                confidence = Math.max(confidence, 0.6);
                signals.push('Symmetrical triangle pattern detected - breakout direction uncertain');
            }
        }
        return {
            pattern: 'triangles',
            confidence,
            description: confidence > 0.5 ? 'Triangle pattern identified' : 'No clear triangle pattern found',
            signals
        };
    }
    async findHeadShouldersPattern(candles) {
        const signals = [];
        let confidence = 0;
        if (candles.length < 30) {
            return {
                pattern: 'head_shoulders',
                confidence: 0,
                description: 'Insufficient data for head and shoulders analysis',
                signals: []
            };
        }
        const recentCandles = candles.slice(-50);
        const highs = this.findPivotHighs(recentCandles, 3);
        if (highs.length >= 3) {
            // Look for three consecutive highs where middle is highest
            for (let i = 0; i < highs.length - 2; i++) {
                const leftShoulder = recentCandles[highs[i]].high;
                const head = recentCandles[highs[i + 1]].high;
                const rightShoulder = recentCandles[highs[i + 2]].high;
                // Head should be higher than both shoulders
                if (head > leftShoulder && head > rightShoulder) {
                    // Shoulders should be roughly equal
                    const shoulderRatio = Math.abs(leftShoulder - rightShoulder) / Math.max(leftShoulder, rightShoulder);
                    if (shoulderRatio < 0.05) { // Shoulders within 5% of each other
                        confidence = 0.8;
                        signals.push('Head and shoulders pattern detected - bearish reversal signal');
                        break;
                    }
                }
            }
        }
        // Check for inverse head and shoulders
        const lows = this.findPivotLows(recentCandles, 3);
        if (lows.length >= 3) {
            for (let i = 0; i < lows.length - 2; i++) {
                const leftShoulder = recentCandles[lows[i]].low;
                const head = recentCandles[lows[i + 1]].low;
                const rightShoulder = recentCandles[lows[i + 2]].low;
                if (head < leftShoulder && head < rightShoulder) {
                    const shoulderRatio = Math.abs(leftShoulder - rightShoulder) / Math.max(leftShoulder, rightShoulder);
                    if (shoulderRatio < 0.05) {
                        confidence = Math.max(confidence, 0.8);
                        signals.push('Inverse head and shoulders pattern detected - bullish reversal signal');
                        break;
                    }
                }
            }
        }
        return {
            pattern: 'head_shoulders',
            confidence,
            description: confidence > 0.5 ? 'Head and shoulders pattern identified' : 'No clear head and shoulders pattern found',
            signals
        };
    }
    async findDoubleTopBottomPattern(candles) {
        const signals = [];
        let confidence = 0;
        if (candles.length < 20) {
            return {
                pattern: 'double_top_bottom',
                confidence: 0,
                description: 'Insufficient data for double top/bottom analysis',
                signals: []
            };
        }
        const recentCandles = candles.slice(-40);
        // Find double top
        const highs = this.findPivotHighs(recentCandles, 3);
        if (highs.length >= 2) {
            for (let i = 0; i < highs.length - 1; i++) {
                const firstTop = recentCandles[highs[i]].high;
                const secondTop = recentCandles[highs[i + 1]].high;
                const priceDiff = Math.abs(firstTop - secondTop) / Math.max(firstTop, secondTop);
                if (priceDiff < 0.02) { // Tops within 2% of each other
                    confidence = 0.7;
                    signals.push('Double top pattern detected - bearish reversal signal');
                    break;
                }
            }
        }
        // Find double bottom
        const lows = this.findPivotLows(recentCandles, 3);
        if (lows.length >= 2) {
            for (let i = 0; i < lows.length - 1; i++) {
                const firstBottom = recentCandles[lows[i]].low;
                const secondBottom = recentCandles[lows[i + 1]].low;
                const priceDiff = Math.abs(firstBottom - secondBottom) / Math.max(firstBottom, secondBottom);
                if (priceDiff < 0.02) {
                    confidence = Math.max(confidence, 0.7);
                    signals.push('Double bottom pattern detected - bullish reversal signal');
                    break;
                }
            }
        }
        return {
            pattern: 'double_top_bottom',
            confidence,
            description: confidence > 0.5 ? 'Double top/bottom pattern identified' : 'No clear double top/bottom pattern found',
            signals
        };
    }
    // Helper methods
    findPivotHighs(candles, lookback) {
        const pivots = [];
        for (let i = lookback; i < candles.length - lookback; i++) {
            let isPivot = true;
            const currentHigh = candles[i].high;
            for (let j = i - lookback; j <= i + lookback; j++) {
                if (j !== i && candles[j].high >= currentHigh) {
                    isPivot = false;
                    break;
                }
            }
            if (isPivot) {
                pivots.push(i);
            }
        }
        return pivots;
    }
    findPivotLows(candles, lookback) {
        const pivots = [];
        for (let i = lookback; i < candles.length - lookback; i++) {
            let isPivot = true;
            const currentLow = candles[i].low;
            for (let j = i - lookback; j <= i + lookback; j++) {
                if (j !== i && candles[j].low <= currentLow) {
                    isPivot = false;
                    break;
                }
            }
            if (isPivot) {
                pivots.push(i);
            }
        }
        return pivots;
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
    countTouches(candles, level, tolerance, type) {
        let touches = 0;
        for (const candle of candles) {
            const testPrice = type === 'support' ? candle.low : candle.high;
            if (Math.abs(testPrice - level) <= tolerance) {
                touches++;
            }
        }
        return touches;
    }
    calculateTrendLine(point1, point2) {
        const slope = (point2.y - point1.y) / (point2.x - point1.x);
        const intercept = point1.y - slope * point1.x;
        return { slope, intercept };
    }
    countTrendLineTouches(candles, line, type) {
        let touches = 0;
        const tolerance = this.calculateATR(candles) * 0.5;
        for (let i = 0; i < candles.length; i++) {
            const expectedPrice = line.slope * i + line.intercept;
            const actualPrice = type === 'support' ? candles[i].low : candles[i].high;
            if (Math.abs(actualPrice - expectedPrice) <= tolerance) {
                touches++;
            }
        }
        return touches;
    }
    calculateVariance(values) {
        const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
        const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
        return squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;
    }
    calculateSlope(points) {
        if (points.length < 2)
            return 0;
        const n = points.length;
        const sumX = points.reduce((sum, p) => sum + p.x, 0);
        const sumY = points.reduce((sum, p) => sum + p.y, 0);
        const sumXY = points.reduce((sum, p) => sum + p.x * p.y, 0);
        const sumXX = points.reduce((sum, p) => sum + p.x * p.x, 0);
        return (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    }
}
//# sourceMappingURL=chartPatterns.js.map