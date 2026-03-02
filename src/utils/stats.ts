/**
 * Statistical utilities for calculating Wilson Confidence Intervals,
 * rolling averages, and control chart limits.
 */

// z-score for 95% confidence interval is approx 1.96.
// For 90%, it is 1.645. We'll use 1.96 for 95%.
const Z_95 = 1.96;

/**
 * Calculates the Wilson Score Confidence Interval for a proportion.
 * @param successes The number of successes (numerator).
 * @param trials The number of trials (denominator).
 * @param z The z-score for the desired confidence level (default: 1.96 for 95%).
 * @returns Array [lowerBound, upperBound] as proportions [0, 1].
 */
export function calculateWilsonCI(successes: number, trials: number, z = Z_95): [number, number] {
    if (trials === 0) return [0, 0];

    const p = successes / trials;
    const n = trials;

    const denominator = 1 + z * z / n;
    const center = p + (z * z) / (2 * n);
    const spread = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));

    const lower = (center - spread) / denominator;
    const upper = (center + spread) / denominator;

    // Clamp to [0,1]
    return [Math.max(0, lower), Math.min(1, upper)];
}

/**
 * Calculates Standard Error (sigma) for a binomial proportion
 * @param pbar The baseline proportion (e.g., 0.45)
 * @param n The sample size for the current period
 */
export function calculateSigma(pbar: number, n: number): number {
    if (n === 0) return 0;
    return Math.sqrt((pbar * (1 - pbar)) / n);
}

/**
 * Calculates the Laney p' overdispersion factor (sigmaZ)
 * @param monthlyData Array of {p, n} pairs from the baseline period
 * @param pbar The overall baseline rate
 */
export function calculateSigmaZ(monthlyData: { p: number, n: number }[], pbar: number): number {
    if (monthlyData.length <= 1) return 1;

    const zScores: number[] = [];
    for (const d of monthlyData) {
        if (d.n === 0) continue;
        const sigmaI = calculateSigma(pbar, d.n);
        if (sigmaI > 0) {
            zScores.push((d.p - pbar) / sigmaI);
        }
    }

    if (zScores.length <= 1) return 1;

    // Standard deviation of z-scores
    const meanZ = zScores.reduce((a, b) => a + b, 0) / zScores.length;
    const variance = zScores.reduce((acc, z) => acc + Math.pow(z - meanZ, 2), 0) / (zScores.length - 1);

    // We floor at 1 so underdispersion doesn't erroneously tighten limits
    return Math.max(1, Math.sqrt(variance));
}

/**
 * Evaluates points against Control Chart Rules
 * Rule 1: Point is outside Action Limits (usually 3 sigma)
 * Rule 2: Point is outside Warning Limits (usually 2 sigma)
 * Rule 3: Shift detected (8 consecutive points on the same side of the centerline)
 */
export function evaluateControlRules(
    value: number,
    pbar: number,
    sigma: number,
    last8Values: (number | null)[],
    useWarningLimits: boolean
): { flag: 'ACTION' | 'WARNING' | 'SHIFT' | 'NONE', reason?: string } {

    if (value === null || sigma === 0) return { flag: 'NONE' };

    const ucl3 = pbar + 3 * sigma;
    const lcl3 = Math.max(0, pbar - 3 * sigma);

    if (value > ucl3 || value < lcl3) {
        return { flag: 'ACTION', reason: `Outside 3σ limits (${(ucl3 * 100).toFixed(1)}% - ${(lcl3 * 100).toFixed(1)}%)` };
    }

    if (useWarningLimits) {
        const ucl2 = pbar + 2 * sigma;
        const lcl2 = Math.max(0, pbar - 2 * sigma);
        if (value > ucl2 || value < lcl2) {
            return { flag: 'WARNING', reason: `Outside 2σ warning limits (${(ucl2 * 100).toFixed(1)}% - ${(lcl2 * 100).toFixed(1)}%)` };
        }
    }

    // Check for Shift (8 points on the same side of pbar)
    // We only care if the current point completes the shift of 8 (i.e. all 8 on same side)
    const recent8 = [...last8Values, value].filter(v => v !== null) as number[];
    if (recent8.length >= 8) {
        const last8 = recent8.slice(-8);
        const allAbove = last8.every(v => v > pbar);
        const allBelow = last8.every(v => v < pbar);
        if (allAbove || allBelow) {
            return { flag: 'SHIFT', reason: `8 consecutive points ${allAbove ? 'above' : 'below'} centerline` };
        }
    }

    return { flag: 'NONE' };
}
