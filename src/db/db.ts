import Dexie from 'dexie';
import type { Table } from 'dexie';
import type { RawCountRecord } from './schema';

export class KPIDatabase extends Dexie {
    records!: Table<RawCountRecord, string>;

    constructor() {
        super('KPIDatabase');
        this.version(1).stores({
            records: 'id, type, timestamp'
        });
    }
}

export const db = new KPIDatabase();
