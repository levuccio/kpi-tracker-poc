import type { RawCountRecord } from '../db/schema';

export interface KPIResult {
    id: string;
    name: string;
    value: number | null; // Null if denominator is 0
    numerator: number;
    denominator: number;
    status: 'GREEN' | 'AMBER' | 'RED' | 'N/A';
    competency: number;
    benchmark: number | null;
    category: 'RI' | 'PI' | 'KPI';
    numeratorLabel: string;
    denominatorLabel: string;
}

type ThresholdRule = 'MIN' | 'MAX'; // MIN = higher is better; MAX = lower is better

export interface KPIDefinition {
    id: string;
    name: string;
    category: 'RI' | 'PI' | 'KPI';
    rule: ThresholdRule;
    competency: number;
    benchmark: number | null;
    numeratorLabel: string;
    denominatorLabel: string;
    calc: (data: RawCountRecord) => { num: number, den: number };
}

export const kpiDefinitions: KPIDefinition[] = [
    // --- Reference Indicators (RIs) ---
    {
        id: 'ri1_oocytes_recovered',
        name: 'Proportion of oocytes recovered',
        category: 'RI',
        rule: 'MIN',
        competency: 80,
        benchmark: 95,
        numeratorLabel: 'Oocytes retrieved',
        denominatorLabel: 'Follicles on trigger day',
        calc: (d) => ({ num: d.oocytesRetrieved || 0, den: d.folliclesOnTriggerDay || 0 })
    },
    {
        id: 'ri2_mii_at_icsi',
        name: 'Proportion of MII oocytes at ICSI',
        category: 'RI',
        rule: 'MIN',
        competency: 75,
        benchmark: 90,
        numeratorLabel: 'MII at ICSI',
        denominatorLabel: 'COCs retrieved',
        calc: (d) => ({ num: d.miiAtIcsi || 0, den: d.cocsRetrieved || 0 })
    },

    // --- Performance Indicators (PIs) ---
    {
        id: 'pi1_sperm_motility',
        name: 'Sperm motility post-prep',
        category: 'PI',
        rule: 'MIN',
        competency: 90,
        benchmark: 95,
        numeratorLabel: 'Progressively motile sperm',
        denominatorLabel: 'Total sperm counted',
        calc: (d) => ({ num: d.ivfProgressivelyMotileSperm || 0, den: d.ivfTotalSpermCounted || 0 })
    },
    {
        id: 'pi3_1pn_ivf',
        name: '1PN rate (IVF)',
        category: 'PI',
        rule: 'MAX',
        competency: 5,
        benchmark: null,
        numeratorLabel: '1PN embryos',
        denominatorLabel: 'COCs inseminated',
        calc: (d) => ({ num: d.onePnIvf || 0, den: d.cocsInseminated || 0 })
    },
    {
        id: 'pi4_1pn_icsi',
        name: '1PN rate (ICSI)',
        category: 'PI',
        rule: 'MAX',
        competency: 3,
        benchmark: null,
        numeratorLabel: '1PN embryos',
        denominatorLabel: 'MII injected',
        calc: (d) => ({ num: d.onePnIcsi || 0, den: d.miiAtIcsi || 0 })
    },
    {
        id: 'pi5_good_blast',
        name: 'Good blastocyst dev rate (Day 5)',
        category: 'PI',
        rule: 'MIN',
        competency: 30,
        benchmark: 40,
        numeratorLabel: 'Good quality blastocysts',
        denominatorLabel: '2PN+2PB (Day 1)',
        calc: (d) => ({ num: d.goodQualityBlastocystsDay5 || 0, den: d.normallyFertilizedDay1 || 0 })
    },

    // --- Key Performance Indicators (KPIs) ---
    {
        id: 'kpi_icsi_damage',
        name: 'ICSI damage rate',
        category: 'KPI',
        rule: 'MAX',
        competency: 10,
        benchmark: 5,
        numeratorLabel: 'Damaged/degenerated',
        denominatorLabel: 'Oocytes injected',
        calc: (d) => ({ num: d.damagedOrDegeneratedAtIcsi || 0, den: d.oocytesInjected || 0 })
    },
    {
        id: 'kpi_icsi_fert',
        name: 'ICSI normal fertilization',
        category: 'KPI',
        rule: 'MIN',
        competency: 65,
        benchmark: 80,
        numeratorLabel: '2PN+2PB',
        denominatorLabel: 'MII injected',
        calc: (d) => ({ num: d.normallyFertilized2pn2pbIcsi || 0, den: d.miiAtIcsi || 0 })
    },
    {
        id: 'kpi_ivf_fert',
        name: 'IVF normal fertilization',
        category: 'KPI',
        rule: 'MIN',
        competency: 60,
        benchmark: 75,
        numeratorLabel: '2PN+2PB',
        denominatorLabel: 'COCs inseminated',
        calc: (d) => ({ num: d.normallyFertilized2pn2pbIvf || 0, den: d.cocsInseminated || 0 })
    },
    {
        id: 'kpi_failed_fert_ivf',
        name: 'Failed fertilization rate (IVF)',
        category: 'KPI',
        rule: 'MAX',
        competency: 5,
        benchmark: null,
        numeratorLabel: 'Cycles with 0% fert',
        denominatorLabel: 'Stimulated IVF cycles',
        calc: (d) => ({ num: d.ivfCyclesNoFertilization || 0, den: d.stimulatedIvfCycles || 0 })
    },
    {
        id: 'kpi_cleavage',
        name: 'Cleavage rate',
        category: 'KPI',
        rule: 'MIN',
        competency: 95,
        benchmark: 99,
        numeratorLabel: 'Cleaved on Day 2',
        denominatorLabel: '2PN+2PB (Day 1)',
        calc: (d) => ({ num: d.cleavedDay2 || 0, den: d.normallyFertilizedDay1 || 0 })
    },
    {
        id: 'kpi_d2_dev',
        name: 'Day 2 embryo development',
        category: 'KPI',
        rule: 'MIN',
        competency: 50,
        benchmark: 80,
        numeratorLabel: '4-cell stage embryos',
        denominatorLabel: '2PN+2PB (Day 1)',
        calc: (d) => ({ num: d.fourCellDay2 || 0, den: d.normallyFertilizedDay1 || 0 })
    },
    {
        id: 'kpi_d3_dev',
        name: 'Day 3 embryo development',
        category: 'KPI',
        rule: 'MIN',
        competency: 45,
        benchmark: 70,
        numeratorLabel: '8-cell stage embryos',
        denominatorLabel: '2PN+2PB (Day 1)',
        calc: (d) => ({ num: d.eightCellDay3 || 0, den: d.normallyFertilizedDay1 || 0 })
    },
    {
        id: 'kpi_d5_dev',
        name: 'Blastocyst development rate',
        category: 'KPI',
        rule: 'MIN',
        competency: 40,
        benchmark: 60,
        numeratorLabel: 'Blastocysts (Day 5)',
        denominatorLabel: '2PN+2PB (Day 1)',
        calc: (d) => ({ num: d.blastocystsDay5 || 0, den: d.normallyFertilizedDay1 || 0 })
    },
    {
        id: 'kpi_successful_biopsy',
        name: 'Successful biopsy rate',
        category: 'KPI',
        rule: 'MIN',
        competency: 90,
        benchmark: 95,
        numeratorLabel: 'DNA detected/amplified',
        denominatorLabel: 'Biopsies performed',
        calc: (d) => ({ num: d.biopsiesWithDnaDetected || 0, den: d.biopsiesPerformed || 0 })
    },
    {
        id: 'kpi_cryosurvival',
        name: 'Blastocyst cryosurvival',
        category: 'KPI',
        rule: 'MIN',
        competency: 90,
        benchmark: 99,
        numeratorLabel: 'Intact after warming',
        denominatorLabel: 'Blastocysts warmed',
        calc: (d) => ({ num: d.intactAfterWarming || 0, den: d.warmed || 0 })
    },
    {
        id: 'kpi_implantation_cleavage',
        name: 'Implantation rate (cleavage)',
        category: 'KPI',
        rule: 'MIN',
        competency: 25,
        benchmark: 35,
        numeratorLabel: 'Gestational sacs',
        denominatorLabel: 'Cleavage embryos transferred',
        calc: (d) => ({ num: d.sacsFromCleavage || 0, den: d.cleavageEmbryosTransferred || 0 })
    },
    {
        id: 'kpi_implantation_blast',
        name: 'Implantation rate (blastocyst)',
        category: 'KPI',
        rule: 'MIN',
        competency: 35,
        benchmark: 60,
        numeratorLabel: 'Gestational sacs',
        denominatorLabel: 'Blastocysts transferred',
        calc: (d) => ({ num: d.sacsFromBlastocysts || 0, den: d.blastocystsTransferred || 0 })
    }
];

export function aggregateRecords(records: RawCountRecord[]): RawCountRecord {
    const aggregated: any = {};
    for (const r of records) {
        for (const [key, value] of Object.entries(r)) {
            if (typeof value === 'number' && key !== 'timestamp') {
                aggregated[key] = (aggregated[key] || 0) + value;
            }
        }
    }
    return aggregated as RawCountRecord;
}

export function evaluateIndicatorStatus(
    value: number | null,
    rule: ThresholdRule,
    competency: number,
    benchmark: number | null
): 'GREEN' | 'AMBER' | 'RED' | 'N/A' {
    if (value === null) return 'N/A';

    if (rule === 'MIN') {
        if (benchmark !== null && value >= benchmark) return 'GREEN';
        if (value >= competency) return benchmark !== null ? 'AMBER' : 'GREEN';
        return 'RED';
    } else {
        // MAX rule
        if (benchmark !== null && value <= benchmark) return 'GREEN';
        if (value <= competency) return benchmark !== null ? 'AMBER' : 'GREEN';
        return 'RED';
    }
}

export function calculateIndicators(records: RawCountRecord[]): KPIResult[] {
    const aggregated = aggregateRecords(records);

    return kpiDefinitions.map(def => {
        const { num, den } = def.calc(aggregated);
        const value = den > 0 ? (num / den) * 100 : null;
        const status = evaluateIndicatorStatus(value, def.rule, def.competency, def.benchmark);

        return {
            id: def.id,
            name: def.name,
            value,
            numerator: num,
            denominator: den,
            status,
            competency: def.competency,
            benchmark: def.benchmark,
            category: def.category,
            numeratorLabel: def.numeratorLabel,
            denominatorLabel: def.denominatorLabel
        };
    });
}
