import { Drawer, Text, Title, Accordion, Stack, Code } from '@mantine/core';

export function GlossaryDrawer({ opened, onClose }: { opened: boolean; onClose: () => void }) {
    return (
        <Drawer opened={opened} onClose={onClose} title={<Title order={3}>Statistical Process Control Glossary</Title>} position="right" size="lg">
            <Stack gap="md">
                <Text>
                    Control charts distinguish between <strong>common cause variation</strong> (normal day-to-day noise) and <strong>special cause variation</strong> (real shifts in performance that need investigation).
                </Text>

                <Accordion defaultValue="baseline" variant="contained">
                    <Accordion.Item value="baseline">
                        <Accordion.Control>Baseline (p̄)</Accordion.Control>
                        <Accordion.Panel>
                            The historical average performance for this KPI. It is the target line around which current performance is measured. It is calculated as the sum of all successes divided by the sum of all trials during the baseline period.
                        </Accordion.Panel>
                    </Accordion.Item>

                    <Accordion.Item value="rolling">
                        <Accordion.Control>Rolling Average</Accordion.Control>
                        <Accordion.Panel>
                            A smoothed line calculating the proportion over a sliding window (e.g., the last 6 months, or the last 50 cases). This helps visualize the true underlying trend by averaging out the noise of individual low-volume months.
                        </Accordion.Panel>
                    </Accordion.Item>

                    <Accordion.Item value="denominator">
                        <Accordion.Control>Denominator (n)</Accordion.Control>
                        <Accordion.Panel>
                            The number of "trials" or "cases" for a given period (e.g., total eggs injected, total blastocysts transferred).
                            <strong>Why it matters:</strong> When the denominator is small, normal random variation is high (a single failure causes a huge percentage drop). Control limits naturally widen to account for this.
                        </Accordion.Panel>
                    </Accordion.Item>

                    <Accordion.Item value="control_limits">
                        <Accordion.Control>Control Limits (UCL / LCL)</Accordion.Control>
                        <Accordion.Panel>
                            Upper and Lower Control Limits represent the boundaries of expected performance.
                            <ul>
                                <li><strong>Action Limit (3σ):</strong> Represents 3 standard deviations from the baseline. If a point falls outside this, there is a &lt;1% chance it is due to random noise. An active investigation is recommended.</li>
                                <li><strong>Warning Limit (2σ):</strong> Represent 2 standard deviations. Points outside this boundary are unusual (approx 5% chance of being noise) and should be monitored closely.</li>
                            </ul>
                            Notice how the limits get wider in months with fewer cases (low <em>n</em>)—this prevents false alarms when volume is low.
                        </Accordion.Panel>
                    </Accordion.Item>

                    <Accordion.Item value="laney">
                        <Accordion.Control>Overdispersion & Laney p' Adjustment</Accordion.Control>
                        <Accordion.Panel>
                            <Text mb="xs">
                                Classic statistics assume biological data perfectly follows a binomial distribution. In reality, IVF data has <em>overdispersion</em>—extra variation introduced by different clinicians, complex patient mixes, or subtle biological shifts.
                            </Text>
                            <Text>
                                The <strong>Laney p' adjustment</strong> calculates how much extra "natural" variance exists in your specific lab (<Code>σz</Code> factor) and widens the control limits accordingly. This is highly recommended for ART as it drastically reduces "false alarms" that traditional charts would flag.
                            </Text>
                        </Accordion.Panel>
                    </Accordion.Item>
                </Accordion>

                <Title order={5} mt="md">When should we investigate?</Title>
                <Text size="sm">
                    1. A single point falls strictly outside the <strong>Action Limit</strong>.<br />
                    2. Two consecutive points fall outside the <strong>Warning Limit</strong>.<br />
                    3. A <strong>Shift</strong> occurs: 8 consecutive points fall continuously below or continuously above the center baseline.<br />
                    4. A <strong>Trend</strong> occurs: 6 consecutive points steadily increasing or steadily decreasing (not currently tracked automatically).
                </Text>

            </Stack>
        </Drawer>
    );
}
