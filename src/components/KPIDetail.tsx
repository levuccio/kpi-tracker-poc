import { useEffect, useState, useMemo } from 'react';
import { ActionIcon, Group, Title, Stack, Text, Card, Badge, Select, Switch, Button, Collapse, Divider, SimpleGrid } from '@mantine/core';
import { IconArrowLeft, IconAlertTriangle, IconBook, IconInfoCircle, IconAdjustments } from '@tabler/icons-react';
import { kpiDefinitions } from '../utils/kpiEngine';
import { GlossaryDrawer } from './GlossaryDrawer';
import ReactECharts from 'echarts-for-react';
import type { RawCountRecord } from '../db/schema';
import { MOCK_RECORDS } from '../data/mockData';
import { calculateSigma, calculateSigmaZ, evaluateControlRules } from '../utils/stats';

export function KPIDetail({ kpiId, onBack }: { kpiId: string; onBack: () => void }) {
    const [records, setRecords] = useState<RawCountRecord[]>([]);
    const [rollingType, setRollingType] = useState<'months' | 'cases'>('months');
    const [rollingValue, setRollingValue] = useState<string>('6');
    const [useLaneyP, setUseLaneyP] = useState<boolean>(true);
    const [glossaryOpened, setGlossaryOpened] = useState(false);
    const [explainerOpened, setExplainerOpened] = useState(false);
    const [layersOpened, setLayersOpened] = useState(true);
    const minDenominatorLimit = 25;

    const [layers, setLayers] = useState({
        monthlyRate: true,
        connectMonthly: true,
        rollingAvg: true,
        baseline: true,
        limits3s: true,
        limits2s: true,
    });

    const def = kpiDefinitions.find(d => d.id === kpiId);

    useEffect(() => {
        if (!def) return;
        setRecords(MOCK_RECORDS.filter(r => r.type === 'MONTHLY'));
    }, [def]);

    const chartData = useMemo(() => {
        if (!def || records.length === 0) return null;

        const targetValue = parseInt(rollingValue, 10);
        const years = records.map(d => d.id);
        const denData = records.map(r => def.calc(r).den);

        // ECharts series data
        const monthlySeriesData: any[] = [];
        const rollingProportions: (number | null)[] = [];
        const limitUCL: (number | null)[] = [];
        const limitLCL: (number | null)[] = [];
        const warningUCL: (number | null)[] = [];
        const warningLCL: (number | null)[] = [];
        const warningBandData: (number | null)[] = [];

        const anomalies: { year: string, flag: string, reason: string }[] = [];

        // Determine global baseline p-bar
        let totalNum = 0, totalDen = 0;
        const baselineData: { p: number, n: number }[] = [];
        records.forEach(r => {
            const res = def.calc(r);
            if (res.den > 0) {
                totalNum += res.num;
                totalDen += res.den;
                baselineData.push({ p: res.num / res.den, n: res.den });
            }
        });
        const pbar = totalDen > 0 ? totalNum / totalDen : 0;
        const sigmaZ = useLaneyP ? calculateSigmaZ(baselineData, pbar) : 1;

        for (let i = 0; i < records.length; i++) {
            const current = def.calc(records[i]);
            const n = current.den;
            const x = current.num;
            const p = n > 0 ? x / n : null;

            // Rolling calculation
            let rollingNum = 0, rollingDen = 0;
            if (rollingType === 'months') {
                const startIdx = Math.max(0, i - targetValue + 1);
                for (let j = startIdx; j <= i; j++) {
                    const res = def.calc(records[j]);
                    rollingNum += res.num;
                    rollingDen += res.den;
                }
            } else { // 'cases'
                let casesAccumulated = 0;
                for (let j = i; j >= 0; j--) {
                    const res = def.calc(records[j]);
                    rollingNum += res.num;
                    rollingDen += res.den;
                    casesAccumulated += res.den;
                    if (casesAccumulated >= targetValue) break;
                }
            }

            rollingProportions.push(rollingDen > 0 ? Number((rollingNum / rollingDen * 100).toFixed(2)) : null);

            let ruleFlag = 'NONE';
            let ruleReason = '';

            // P-Chart Limits using n_i
            if (n > 0) {
                const sigma = calculateSigma(pbar, n) * sigmaZ; // Apply Laney p' adjustment

                const ucl3 = pbar + 3 * sigma;
                const lcl3 = Math.max(0, pbar - 3 * sigma);
                limitUCL.push(Number((Math.min(1, ucl3) * 100).toFixed(2)));
                limitLCL.push(Number((Math.max(0, lcl3) * 100).toFixed(2)));

                const ucl2 = pbar + 2 * sigma;
                const lcl2 = Math.max(0, pbar - 2 * sigma);
                const clUcl2 = Number((Math.min(1, ucl2) * 100).toFixed(2));
                const clLcl2 = Number((Math.max(0, lcl2) * 100).toFixed(2));
                warningUCL.push(clUcl2);
                warningLCL.push(clLcl2);
                warningBandData.push(Number((clUcl2 - clLcl2).toFixed(2)));

                if (n >= minDenominatorLimit) {
                    const currentVal = p;
                    const last8 = monthlySeriesData.map(d => d.value !== null ? d.value / 100 : null).slice(-7);

                    if (currentVal !== null) {
                        const evalResult = evaluateControlRules(currentVal, pbar, sigma, last8, true);
                        ruleFlag = evalResult.flag;
                        ruleReason = evalResult.reason || '';

                        if (evalResult.flag !== 'NONE') {
                            anomalies.push({
                                year: records[i].id,
                                flag: evalResult.flag,
                                reason: evalResult.reason || 'Unknown anomaly'
                            });
                        }
                    }
                } else {
                    ruleFlag = 'LOW_VOLUME';
                    ruleReason = `Expected variation high ($n=${n} < ${minDenominatorLimit}$).`;
                }
            } else {
                limitUCL.push(null); limitLCL.push(null);
                warningUCL.push(null); warningLCL.push(null); warningBandData.push(null);
                ruleFlag = 'LOW_VOLUME';
            }

            // Save rich data for tooltips
            monthlySeriesData.push({
                value: p !== null ? Number((p * 100).toFixed(2)) : null,
                raw_x: x,
                raw_n: n,
                pbar_expected: Number((pbar * n).toFixed(1)),
                flag: ruleFlag,
                reason: ruleReason
            });
        }

        const markLineData: any[] = [];
        if (layers.baseline) {
            markLineData.push({ yAxis: Number((pbar * 100).toFixed(2)), name: 'Baseline', label: { formatter: 'Baseline', position: 'start', textBorderWidth: 0, textShadowBlur: 0, color: '#dee2e6' }, lineStyle: { color: '#adb5bd', width: 2, type: 'dashed' } });
        }
        markLineData.push({ yAxis: def.competency, name: 'Competency', label: { formatter: 'Competency', position: 'end', textBorderWidth: 0, textShadowBlur: 0, color: '#dee2e6' }, lineStyle: { color: '#fd7e14', type: 'solid' } });
        if (def.benchmark) {
            markLineData.push({ yAxis: def.benchmark, name: 'Benchmark', label: { formatter: 'Benchmark', position: 'insideEndTop', textBorderWidth: 0, textShadowBlur: 0, color: '#dee2e6' }, lineStyle: { color: '#40c057', type: 'solid' } });
        }

        return {
            title: { show: false },
            tooltip: {
                trigger: 'axis',
                formatter: function (params: any) {
                    if (!Array.isArray(params)) {
                        return '<strong>' + params.name + '</strong>: ' + (params.value ?? '');
                    }
                    const monthPt = params.find((p: any) => p.seriesName === 'Monthly Rate');
                    if (!monthPt || !monthPt.data || monthPt.data.raw_x === undefined) {
                        return params.map((p: any) => `<strong>${p.seriesName}</strong>: ${p.value ?? ''}`).join('<br/>');
                    }

                    const d = monthPt.data;
                    const expected = d.pbar_expected;
                    const diff = (d.raw_x - expected).toFixed(1);
                    const diffNum = parseFloat(diff);
                    const diffSignText = diffNum > 0 ? 'more' : 'less';
                    const absDiff = Math.abs(diffNum).toFixed(1);

                    let signalHtml = '<span style="color: green; font-weight: bold;">Normal</span>';
                    if (d.flag === 'LOW_VOLUME') signalHtml = '<span style="color: gray;">Normal (low volume)</span>';
                    else if (d.flag === 'ACTION') signalHtml = '<span style="color: red; font-weight: bold;">Action</span> (highly unlikely due to chance)';
                    else if (d.flag === 'WARNING' || d.flag === 'SHIFT') signalHtml = '<span style="color: orange; font-weight: bold;">Warning</span> (outside usual variation)';

                    let extraHtml = '';
                    const roll = params.find((p: any) => p.seriesName === 'Rolling avg');
                    const ucl = params.find((p: any) => p.seriesName === 'UCL (3σ)');
                    const lcl = params.find((p: any) => p.seriesName === 'LCL (3σ)');

                    if (roll && roll.value !== null) extraHtml += '<br/><br/><strong>Rolling Avg:</strong> ' + roll.value + '%';
                    if (ucl && ucl.value !== null) extraHtml += '<br/><strong>3σ Upper Limit:</strong> ' + ucl.value + '%';
                    if (lcl && lcl.value !== null) extraHtml += '<br/><strong>3σ Lower Limit:</strong> ' + lcl.value + '%';

                    return '<strong>Month: ' + monthPt.name + '</strong><br/><br/>' +
                        '<em>' + def.numeratorLabel + ':</em> <strong>' + d.raw_x + '</strong><br/>' +
                        '<em>' + def.denominatorLabel + ':</em> <strong>' + d.raw_n + '</strong><br/>' +
                        'Rate: <strong>' + d.value + '%</strong><br/><br/>' +
                        'Based on baseline, expected ≈ ' + expected + '<br/>' +
                        'This month had ' + absDiff + ' ' + diffSignText + ' than expected<br/><br/>' +
                        'Signal: ' + signalHtml + extraHtml;
                }
            },
            grid: [
                { left: '4%', right: '15%', top: '5%', height: '60%', containLabel: true },
                { left: '4%', right: '15%', top: '78%', height: '15%', containLabel: true }
            ],
            xAxis: [
                { type: 'category', boundaryGap: false, data: years, gridIndex: 0 },
                { type: 'category', boundaryGap: false, data: years, gridIndex: 1, show: false }
            ],
            yAxis: [
                {
                    type: 'value',
                    gridIndex: 0,
                    min: 0,
                    max: def.rule === 'MAX' ? Math.max(30, def.competency * 1.5) : 100,
                    splitLine: { show: true, lineStyle: { type: 'dotted', color: '#dee2e6' } }
                },
                {
                    type: 'value',
                    gridIndex: 1,
                    splitLine: { show: false },
                    axisLabel: { show: false },
                    axisTick: { show: false },
                    axisLine: { show: false }
                }
            ],
            series: [
                // 2S Warning Band implementation (stacked area)
                ...(layers.limits2s ? [
                    {
                        name: 'Warning Zone (LCL)',
                        type: 'line',
                        xAxisIndex: 0,
                        yAxisIndex: 0,
                        data: warningLCL,
                        stack: 'WarningZone',
                        symbol: 'none',
                        lineStyle: { opacity: 0 },
                        step: 'end'
                    },
                    {
                        name: 'Warning Zone (Band)',
                        type: 'line',
                        xAxisIndex: 0,
                        yAxisIndex: 0,
                        data: warningBandData,
                        stack: 'WarningZone',
                        symbol: 'none',
                        lineStyle: { opacity: 0 },
                        areaStyle: { color: 'rgba(255, 193, 7, 0.15)' },
                        step: 'end'
                    }
                ] : []),
                ...(layers.connectMonthly ? [{
                    name: 'Monthly line',
                    type: 'line',
                    xAxisIndex: 0, yAxisIndex: 0,
                    data: monthlySeriesData.map(d => d.value),
                    lineStyle: { width: 1, color: '#1864ab' },
                    symbol: 'none',
                    emphasis: { focus: 'series' }
                }] : []),
                ...(layers.monthlyRate ? [{
                    name: 'Monthly Rate', // Tooltip matches this
                    type: 'scatter',
                    xAxisIndex: 0, yAxisIndex: 0,
                    data: monthlySeriesData,
                    symbolSize: 8,
                    emphasis: { focus: 'series' },
                    itemStyle: {
                        color: '#1864ab',
                        shadowBlur: function (params: any) {
                            if (params.data.flag === 'ACTION') return 15;
                            if (params.data.flag === 'WARNING' || params.data.flag === 'SHIFT') return 10;
                            return 0;
                        },
                        shadowColor: function (params: any) {
                            if (params.data.flag === 'ACTION') return '#fa5252';
                            if (params.data.flag === 'WARNING' || params.data.flag === 'SHIFT') return '#fd7e14';
                            return 'transparent';
                        }
                    }
                }] : []),
                ...(layers.rollingAvg ? [{
                    name: 'Rolling avg',
                    type: 'line',
                    xAxisIndex: 0, yAxisIndex: 0,
                    data: rollingProportions,
                    smooth: true,
                    lineStyle: { width: 3, color: '#339af0' },
                    symbol: 'none',
                    emphasis: { focus: 'series' }
                }] : []),
                ...(layers.limits3s ? [
                    {
                        name: 'UCL (3σ)',
                        type: 'line',
                        xAxisIndex: 0, yAxisIndex: 0,
                        data: limitUCL,
                        step: 'end',
                        lineStyle: { color: '#fa5252', type: 'dashed', width: 2 },
                        symbol: 'none',
                        emphasis: { focus: 'series' }
                    },
                    {
                        name: 'LCL (3σ)',
                        type: 'line',
                        xAxisIndex: 0, yAxisIndex: 0,
                        data: limitLCL,
                        step: 'end',
                        lineStyle: { color: '#fa5252', type: 'dashed', width: 2 },
                        symbol: 'none',
                        emphasis: { focus: 'series' }
                    }
                ] : []),
                {
                    name: 'ReferenceLines',
                    type: 'line',
                    xAxisIndex: 0, yAxisIndex: 0,
                    emphasis: { focus: 'series' },
                    markLine: {
                        symbol: ['none', 'none'],
                        data: markLineData,
                        tooltip: { show: true, formatter: '{b}: {c}' }
                    }
                },
                // Volume bar on second axis
                {
                    name: 'Volume (n)',
                    type: 'bar',
                    xAxisIndex: 1, yAxisIndex: 1,
                    data: denData,
                    itemStyle: { color: '#adb5bd' },
                    tooltip: { show: true, formatter: '{a}: {c}' }
                }
            ],
            anomalies,
            sigmaZ
        };
    }, [records, def, rollingType, rollingValue, layers, useLaneyP]);

    if (!def) return <Text>KPI not found</Text>;

    return (
        <Stack>
            <Group justify="space-between">
                <Group>
                    <ActionIcon variant="light" size="lg" onClick={onBack}>
                        <IconArrowLeft />
                    </ActionIcon>
                    <Title order={2}>{def.name}</Title>
                    <Badge color={def.rule === 'MAX' ? 'orange' : 'teal'}>Rule: {def.rule}</Badge>
                </Group>
                <Button variant="light" leftSection={<IconBook size={16} />} onClick={() => setGlossaryOpened(true)}>
                    Statistical Glossary
                </Button>
            </Group>

            <GlossaryDrawer opened={glossaryOpened} onClose={() => setGlossaryOpened(false)} />

            <Card withBorder shadow="sm" p="md" radius="md">
                <Group justify="space-between" align="center" style={{ cursor: 'pointer' }} onClick={() => setLayersOpened(o => !o)}>
                    <Group gap="xs">
                        <IconAdjustments color="var(--mantine-color-dark-filled)" />
                        <Title order={5}>Chart Controls & Layers</Title>
                    </Group>
                    <Text size="sm">{layersOpened ? 'Hide' : 'Show'}</Text>
                </Group>
                <Collapse in={layersOpened}>
                    <Divider my="sm" />
                    <Group align="flex-start" gap="xl">
                        <Stack gap="xs" w="100%">
                            <Text fw={500} size="sm">Visible Chart Layers</Text>
                            <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="md">
                                <Switch size="sm" label="Monthly rate (dots)" checked={layers.monthlyRate} onChange={(event) => { const checked = event.currentTarget.checked; setLayers(l => ({ ...l, monthlyRate: checked })); }} />
                                <Switch size="sm" label="Connect monthly points" checked={layers.connectMonthly} onChange={(event) => { const checked = event.currentTarget.checked; setLayers(l => ({ ...l, connectMonthly: checked })); }} />
                                <Switch size="sm" label="Rolling average" checked={layers.rollingAvg} onChange={(event) => { const checked = event.currentTarget.checked; setLayers(l => ({ ...l, rollingAvg: checked })); }} />
                                <Switch size="sm" label="Baseline limit" checked={layers.baseline} onChange={(event) => { const checked = event.currentTarget.checked; setLayers(l => ({ ...l, baseline: checked })); }} />
                                <Switch size="sm" label="3σ limits (Action)" checked={layers.limits3s} onChange={(event) => { const checked = event.currentTarget.checked; setLayers(l => ({ ...l, limits3s: checked })); }} />
                                <Switch size="sm" label="2σ warning band" checked={layers.limits2s} onChange={(event) => { const checked = event.currentTarget.checked; setLayers(l => ({ ...l, limits2s: checked })); }} />
                            </SimpleGrid>
                        </Stack>
                    </Group>
                </Collapse>
            </Card>

            <Card withBorder shadow="sm" p="md" radius="md">
                <Title order={5} mb="md">Rolling Limits Configuration</Title>
                <Group align="flex-start" gap="xl">
                    <Select
                        size="sm"
                        label="Rolling Type"
                        value={rollingType}
                        onChange={(v) => { if (v) { setRollingType(v as 'months' | 'cases'); setRollingValue(v === 'months' ? '6' : '50'); } }}
                        data={[
                            { value: 'months', label: 'By Months' },
                            { value: 'cases', label: 'By Cases' }
                        ]}
                    />
                    <Select
                        size="sm"
                        label="Window Size"
                        value={rollingValue}
                        onChange={(v) => v && setRollingValue(v)}
                        data={
                            rollingType === 'months'
                                ? [{ value: '3', label: '3 Months' }, { value: '6', label: '6 Months' }, { value: '12', label: '12 Months' }]
                                : [{ value: '30', label: '30 Cases' }, { value: '50', label: '50 Cases' }, { value: '100', label: '100 Cases' }]
                        }
                    />
                    <Switch
                        mt="xl"
                        label="Laney p' (Overdispersion factor)"
                        description={chartData ? `Current active σz: ${chartData.sigmaZ.toFixed(2)}` : ''}
                        checked={useLaneyP}
                        onChange={(e) => setUseLaneyP(e.currentTarget.checked)}
                    />
                </Group>
            </Card>

            <Card withBorder shadow="sm" p="lg" radius="md">
                {chartData ? <ReactECharts option={chartData} notMerge={true} style={{ height: 600 }} /> : <Text>Loading chart...</Text>}
            </Card>

            {chartData && chartData.anomalies.length > 0 && (
                <Card withBorder shadow="sm" p="md" radius="md" style={{ borderColor: 'var(--mantine-color-red-outline)' }}>
                    <Group mb="sm">
                        <IconAlertTriangle color="red" />
                        <Title order={4} c="red">Detected Statistical Anomalies</Title>
                    </Group>
                    <Stack gap="xs">
                        {chartData.anomalies.slice(-5).reverse().map((a: any, i: number) => (
                            <Group key={i}>
                                <Badge color={a.flag === 'ACTION' ? 'red' : 'orange'}>{a.year}</Badge>
                                <Text size="sm"><strong>{a.flag}</strong>: {a.reason}</Text>
                            </Group>
                        ))}
                    </Stack>
                </Card>
            )}

            <Card withBorder shadow="sm" p="md" radius="md" bg="blue.0" style={{ borderColor: 'var(--mantine-color-blue-outline)' }}>
                <Group justify="space-between" mb="xs" style={{ cursor: 'pointer' }} onClick={() => setExplainerOpened(o => !o)}>
                    <Group gap="xs">
                        <IconInfoCircle color="var(--mantine-color-blue-main)" />
                        <Title order={5} c="blue.9">What this means (Clinical Context)</Title>
                    </Group>
                    <Text size="sm" c="blue.9">{explainerOpened ? 'Hide' : 'Show'}</Text>
                </Group>
                <Collapse in={explainerOpened}>
                    <Stack gap="xs" mt="sm">
                        <Text size="sm"><strong>Numerator (x):</strong> {def.numeratorLabel}</Text>
                        <Text size="sm"><strong>Denominator (n):</strong> {def.denominatorLabel}</Text>
                        <Text size="sm">
                            <strong>Why do the control limits move?</strong><br />
                            Control limits show the range where results typically fall due to normal random variation given the number of cases that month (<em>n</em>). Months with fewer cases have wider limits because a single success or failure causes a huge percentage swing.
                        </Text>
                        <Text size="sm">
                            <strong>Signals Explained:</strong><br />
                            If a month is outside the Action (3σ) limit, it is highly unlikely to be random noise. This should trigger an active review (check media, equipment, protocol changes, staff, or patient mix).
                        </Text>
                        <Text size="sm">
                            <strong>Laney p' Adjustment:</strong><br />
                            Reduces false alarms. Because biological data inherently carries extra variability (overdispersion), Laney p' calculation widens the statistical limits based on your lab's historic variance to prevent constant unnecessary flags.
                        </Text>
                    </Stack>
                </Collapse>
            </Card>
        </Stack>
    );
}
