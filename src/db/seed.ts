import { db } from './db';
import type { RawCountRecord } from './schema';

// Helper to generate a random number within a range
function randInt(min: number, max: number) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Helper to generate binomial-like successes given n and probability p
// We add some extra variance to simulate "real world" overdispersion.
function randBinomialWithNoise(n: number, p: number, maxVarianceFactor = 0.2) {
    let successes = 0;

    // Add noise to the base probability (e.g., instead of always p=0.8, it might be 0.72 to 0.88 this month)
    const noisyP = p + (Math.random() * 2 - 1) * maxVarianceFactor * p;
    const finalP = Math.max(0, Math.min(1, noisyP));

    for (let i = 0; i < n; i++) {
        if (Math.random() < finalP) successes++;
    }
    return successes;
}

export async function seedDatabaseIfEmpty() {
    const count = await db.records.count();
    if (count > 0) {
        // For development, if we want to re-seed with monthly data, we can clear it here temporarily.
        // Un-comment the next line to wipe old annual data and replace with monthly 3-year data.
        await db.records.clear();
    }

    console.log('Seeding fictional 36-month dataset (2023-2025)...');

    const seedData: RawCountRecord[] = [];
    const startDate = new Date('2023-01-01');

    for (let monthOffset = 0; monthOffset < 36; monthOffset++) {
        const currentDate = new Date(startDate.getTime());
        currentDate.setMonth(startDate.getMonth() + monthOffset);

        const year = currentDate.getFullYear();
        const monthNum = currentDate.getMonth() + 1;
        const monthStr = monthNum < 10 ? `0${monthNum}` : `${monthNum}`;
        const id = `${year}-${monthStr}`;

        // Base caseload for this month (varies)
        const baseCases = randInt(15, 45);

        const oocytesRetrieved = baseCases * randInt(8, 14);
        const follicles = Math.round(oocytesRetrieved / 0.85); // roughly 85% recovery

        const cocsRetrieved = oocytesRetrieved; // Simplify
        const miiAtIcsi = Math.round(cocsRetrieved * 0.75); // roughly 75% mature

        // ICSI Cohort
        const oocytesInjected = miiAtIcsi;
        const damagedOrDegeneratedAtIcsi = randBinomialWithNoise(oocytesInjected, 0.05); // ~5% damage
        const normallyFertilized2pn2pbIcsi = randBinomialWithNoise(oocytesInjected - damagedOrDegeneratedAtIcsi, 0.85); // ~85% fert

        // IVF Cohort
        const cocsInseminated = randInt(20, 60);
        const normallyFertilized2pn2pbIvf = randBinomialWithNoise(cocsInseminated, 0.80); // ~80% fert
        const stimulatedIvfCycles = randInt(5, 15);
        const ivfCyclesNoFertilization = randBinomialWithNoise(stimulatedIvfCycles, 0.02); // ~2% failed fert

        // Embryos
        const normallyFertilizedDay1 = normallyFertilized2pn2pbIcsi + normallyFertilized2pn2pbIvf;
        const cleavedDay2 = randBinomialWithNoise(normallyFertilizedDay1, 0.99); // ~99% cleavage
        const fourCellDay2 = randBinomialWithNoise(normallyFertilizedDay1, 0.85); // ~85% 4-cell D2
        const eightCellDay3 = randBinomialWithNoise(normallyFertilizedDay1, 0.60); // ~60% 8-cell D3

        // Let's create a shift in Blastocyst dev rate in late 2024 to trigger the 8-point warning rule
        let blastDevRate = 0.65; // ~65% base
        if (year === 2024 && monthNum >= 8) {
            blastDevRate = 0.45; // Significant drop!
        }

        const blastocystsDay5 = randBinomialWithNoise(normallyFertilizedDay1, blastDevRate, 0.1);
        const goodQualityBlastocystsDay5 = Math.min(blastocystsDay5, randBinomialWithNoise(normallyFertilizedDay1, blastDevRate * 0.85));

        // Cryo
        const warmed = randInt(15, 40);
        const intactAfterWarming = randBinomialWithNoise(warmed, 0.99); // ~99% survival

        // PGT
        const biopsiesPerformed = randInt(5, 20);
        const biopsiesWithDnaDetected = randBinomialWithNoise(biopsiesPerformed, 0.98); // ~98% success

        // Implantation
        const cleavageEmbryosTransferred = randInt(10, 25);
        const sacsFromCleavage = randBinomialWithNoise(cleavageEmbryosTransferred, 0.35); // ~35% impl

        const blastocystsTransferred = randInt(20, 45);
        const sacsFromBlastocysts = randBinomialWithNoise(blastocystsTransferred, 0.60); // ~60% impl

        seedData.push({
            id,
            type: 'MONTHLY',
            timestamp: currentDate.getTime(),

            folliclesOnTriggerDay: follicles,
            oocytesRetrieved,
            cocsRetrieved,

            miiAtIcsi,
            oocytesInjected,
            damagedOrDegeneratedAtIcsi,
            normallyFertilized2pn2pbIcsi,

            cocsInseminated,
            normallyFertilized2pn2pbIvf,
            stimulatedIvfCycles,
            ivfCyclesNoFertilization,

            normallyFertilizedDay1,
            cleavedDay2,
            fourCellDay2,
            eightCellDay3,
            blastocystsDay5,
            goodQualityBlastocystsDay5,

            warmed,
            intactAfterWarming,

            biopsiesPerformed,
            biopsiesWithDnaDetected,

            cleavageEmbryosTransferred,
            sacsFromCleavage,
            blastocystsTransferred,
            sacsFromBlastocysts,
        });
    }

    await db.records.bulkAdd(seedData);
    console.log('Database seeded with 36 months of data.');
}
