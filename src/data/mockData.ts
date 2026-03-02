import type { RawCountRecord } from '../db/schema';

// Simple deterministic PRNG so numbers stay identical on every reload/deployment
function sfc32(a: number, b: number, c: number, d: number) {
    return function () {
        a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
        let t = (a + b) | 0;
        a = b ^ b >>> 9;
        b = c + (c << 3) | 0;
        c = (c << 21 | c >>> 11);
        d = d + 1 | 0;
        t = t + d | 0;
        c = c + t | 0;
        return (t >>> 0) / 4294967296;
    }
}

// Fixed seed generates the same numbers every time
const prng = sfc32(1337, 42, 9001, 101010);

function randInt(min: number, max: number) {
    return Math.floor(prng() * (max - min + 1)) + min;
}

function randBinomialWithNoise(n: number, p: number, maxVarianceFactor = 0.2) {
    let successes = 0;
    const noisyP = p + (prng() * 2 - 1) * maxVarianceFactor * p;
    const finalP = Math.max(0, Math.min(1, noisyP));
    for (let i = 0; i < n; i++) {
        if (prng() < finalP) successes++;
    }
    return successes;
}

export const MOCK_RECORDS: RawCountRecord[] = (function generateMockData() {
    const seedData: RawCountRecord[] = [];
    const startDate = new Date('2023-01-01');

    for (let monthOffset = 0; monthOffset < 36; monthOffset++) {
        const currentDate = new Date(startDate.getTime());
        currentDate.setMonth(startDate.getMonth() + monthOffset);

        const year = currentDate.getFullYear();
        const monthNum = currentDate.getMonth() + 1;
        const monthStr = monthNum < 10 ? `0${monthNum}` : `${monthNum}`;
        const id = `${year}-${monthStr}`;

        const baseCases = randInt(15, 45);
        const oocytesRetrieved = baseCases * randInt(8, 14);
        const follicles = Math.round(oocytesRetrieved / 0.85);

        const cocsRetrieved = oocytesRetrieved;
        const miiAtIcsi = Math.round(cocsRetrieved * 0.75);

        const oocytesInjected = miiAtIcsi;
        const damagedOrDegeneratedAtIcsi = randBinomialWithNoise(oocytesInjected, 0.05);
        const normallyFertilized2pn2pbIcsi = randBinomialWithNoise(oocytesInjected - damagedOrDegeneratedAtIcsi, 0.85);

        const cocsInseminated = randInt(20, 60);
        const normallyFertilized2pn2pbIvf = randBinomialWithNoise(cocsInseminated, 0.80);
        const stimulatedIvfCycles = randInt(5, 15);
        const ivfCyclesNoFertilization = randBinomialWithNoise(stimulatedIvfCycles, 0.02);

        const normallyFertilizedDay1 = normallyFertilized2pn2pbIcsi + normallyFertilized2pn2pbIvf;
        const cleavedDay2 = randBinomialWithNoise(normallyFertilizedDay1, 0.99);
        const fourCellDay2 = randBinomialWithNoise(normallyFertilizedDay1, 0.85);
        const eightCellDay3 = randBinomialWithNoise(normallyFertilizedDay1, 0.60);

        let blastDevRate = 0.65;
        if (year === 2024 && monthNum >= 8) {
            blastDevRate = 0.45;
        }

        const blastocystsDay5 = randBinomialWithNoise(normallyFertilizedDay1, blastDevRate, 0.1);
        const goodQualityBlastocystsDay5 = Math.min(blastocystsDay5, randBinomialWithNoise(normallyFertilizedDay1, blastDevRate * 0.85));

        const warmed = randInt(15, 40);
        const intactAfterWarming = randBinomialWithNoise(warmed, 0.99);

        const biopsiesPerformed = randInt(5, 20);
        const biopsiesWithDnaDetected = randBinomialWithNoise(biopsiesPerformed, 0.98);

        const cleavageEmbryosTransferred = randInt(10, 25);
        const sacsFromCleavage = randBinomialWithNoise(cleavageEmbryosTransferred, 0.35);

        const blastocystsTransferred = randInt(20, 45);
        const sacsFromBlastocysts = randBinomialWithNoise(blastocystsTransferred, 0.60);

        seedData.push({
            id, type: 'MONTHLY', timestamp: currentDate.getTime(),
            folliclesOnTriggerDay: follicles, oocytesRetrieved, cocsRetrieved,
            miiAtIcsi, oocytesInjected, damagedOrDegeneratedAtIcsi, normallyFertilized2pn2pbIcsi,
            cocsInseminated, normallyFertilized2pn2pbIvf, stimulatedIvfCycles, ivfCyclesNoFertilization,
            normallyFertilizedDay1, cleavedDay2, fourCellDay2, eightCellDay3, blastocystsDay5, goodQualityBlastocystsDay5,
            warmed, intactAfterWarming, biopsiesPerformed, biopsiesWithDnaDetected,
            cleavageEmbryosTransferred, sacsFromCleavage, blastocystsTransferred, sacsFromBlastocysts,
        });
    }
    return seedData;
})();
