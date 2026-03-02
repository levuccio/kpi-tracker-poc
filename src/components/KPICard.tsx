import { Card, Text, Group, Badge } from '@mantine/core';
import type { KPIResult } from '../utils/kpiEngine';

export function KPICard({ kpi, onClick }: { kpi: KPIResult; onClick: () => void }) {
    const colorMap = {
        GREEN: 'teal',
        AMBER: 'yellow',
        RED: 'red',
        'N/A': 'gray',
    };

    const statusColor = colorMap[kpi.status] || 'blue';

    return (
        <Card shadow="sm" padding="lg" radius="md" withBorder onClick={onClick} style={{ cursor: 'pointer', transition: 'transform 0.2s', '&:hover': { transform: 'scale(1.02)' } }}>
            <Group justify="space-between" mt="md" mb="xs">
                <Text fw={600} size="sm">{kpi.name}</Text>
                <Badge color={statusColor} variant="light">
                    {kpi.status}
                </Badge>
            </Group>

            <Text fw={700} size="xl" mt="md" c={statusColor}>
                {kpi.value !== null ? `${kpi.value.toFixed(1)}%` : 'No Data'}
            </Text>

            <Text size="xs" c="dimmed" mt="xs">
                {kpi.numerator} / {kpi.denominator}
            </Text>

            {/* Simple indicator bands info */}
            <Group mt="xl" justify="space-between">
                <Text size="xs" c="dimmed">Competency: {kpi.competency}%</Text>
                {kpi.benchmark !== null && (
                    <Text size="xs" c="dimmed">Benchmark: {kpi.benchmark}%</Text>
                )}
            </Group>
        </Card>
    );
}
