import { useEffect, useState } from 'react';
import { SimpleGrid, Title, Stack, Group, Select } from '@mantine/core';
import { MOCK_RECORDS } from '../data/mockData';

import { calculateIndicators } from '../utils/kpiEngine';
import type { KPIResult } from '../utils/kpiEngine';
import { KPICard } from './KPICard';

export function KPIDashboard({ onSelectKpi }: { onSelectKpi: (kpiId: string) => void }) {
    const [kpis, setKpis] = useState<KPIResult[]>([]);
    const [selectedYear, setSelectedYear] = useState<string>('2025');

    useEffect(() => {
        const load = () => {
            const data = MOCK_RECORDS.filter(r => r.id.startsWith(selectedYear));
            const allIndicators = calculateIndicators(data);
            setKpis(allIndicators.filter(k => k.category === 'KPI'));
        };
        load();
    }, [selectedYear]);

    return (
        <Stack>
            <Group justify="space-between" align="flex-end" mb="md">
                <Title order={2}>KPI Dashboard</Title>
                <Select
                    label="Reporting Year"
                    value={selectedYear}
                    onChange={(v) => v && setSelectedYear(v)}
                    data={['2023', '2024', '2025']}
                />
            </Group>

            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3, xl: 4 }} spacing="lg">
                {kpis.map(kpi => (
                    <KPICard key={kpi.id} kpi={kpi} onClick={() => onSelectKpi(kpi.id)} />
                ))}
            </SimpleGrid>
        </Stack>
    );
}
