export interface RawCountRecord {
  id: string; // "YYYY-MM" or "YYYY"
  type: 'MONTHLY' | 'ANNUAL';
  timestamp: number;
  
  // Oocytes / ICSI
  folliclesOnTriggerDay?: number;
  oocytesRetrieved?: number;
  cocsRetrieved?: number;
  miiAtIcsi?: number;
  oocytesInjected?: number;
  damagedOrDegeneratedAtIcsi?: number;
  normallyFertilized2pn2pbIcsi?: number;
  onePnIcsi?: number;
  
  // IVF
  cocsInseminated?: number;
  normallyFertilized2pn2pbIvf?: number;
  stimulatedIvfCycles?: number;
  ivfCyclesNoFertilization?: number;
  onePnIvf?: number;
  ivfProgressivelyMotileSperm?: number;
  ivfTotalSpermCounted?: number;
  
  // Embryo dev
  normallyFertilizedDay1?: number;
  cleavedDay2?: number;
  fourCellDay2?: number;
  eightCellDay3?: number;
  blastocystsDay5?: number;
  goodQualityBlastocystsDay5?: number;
  
  // Cryo
  warmed?: number;
  intactAfterWarming?: number;
  
  // PGT
  biopsiesPerformed?: number;
  biopsiesWithDnaDetected?: number;
  
  // Implantation
  cleavageEmbryosTransferred?: number;
  sacsFromCleavage?: number;
  blastocystsTransferred?: number;
  sacsFromBlastocysts?: number;
}
