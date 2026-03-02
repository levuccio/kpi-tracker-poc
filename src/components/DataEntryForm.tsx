import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { TextInput, Button, Group, Stack, Fieldset, Select, NumberInput, Title, Notification } from '@mantine/core';
import { db } from '../db/db';
import { useState } from 'react';
import type { RawCountRecord } from '../db/schema';
import { IconCheck } from '@tabler/icons-react';

const formSchema = z.object({
    id: z.string().min(4, 'Required (e.g., 2026 or 2026-03)'),
    type: z.enum(['MONTHLY', 'ANNUAL']),
    // Oocytes/ICSI
    folliclesOnTriggerDay: z.number().min(0).optional(),
    oocytesRetrieved: z.number().min(0).optional(),
    cocsRetrieved: z.number().min(0).optional(),
    miiAtIcsi: z.number().min(0).optional(),
    oocytesInjected: z.number().min(0).optional(),
    damagedOrDegeneratedAtIcsi: z.number().min(0).optional(),
    normallyFertilized2pn2pbIcsi: z.number().min(0).optional(),
    onePnIcsi: z.number().min(0).optional(),

    // IVF
    cocsInseminated: z.number().min(0).optional(),
    normallyFertilized2pn2pbIvf: z.number().min(0).optional(),
    stimulatedIvfCycles: z.number().min(0).optional(),
    ivfCyclesNoFertilization: z.number().min(0).optional(),
    onePnIvf: z.number().min(0).optional(),
    ivfProgressivelyMotileSperm: z.number().min(0).optional(),
    ivfTotalSpermCounted: z.number().min(0).optional(),

    // Embryo dev
    normallyFertilizedDay1: z.number().min(0).optional(),
    cleavedDay2: z.number().min(0).optional(),
    fourCellDay2: z.number().min(0).optional(),
    eightCellDay3: z.number().min(0).optional(),
    blastocystsDay5: z.number().min(0).optional(),
    goodQualityBlastocystsDay5: z.number().min(0).optional(),

    // Cryo
    warmed: z.number().min(0).optional(),
    intactAfterWarming: z.number().min(0).optional(),

    // PGT
    biopsiesPerformed: z.number().min(0).optional(),
    biopsiesWithDnaDetected: z.number().min(0).optional(),

    // Implantation
    cleavageEmbryosTransferred: z.number().min(0).optional(),
    sacsFromCleavage: z.number().min(0).optional(),
    blastocystsTransferred: z.number().min(0).optional(),
    sacsFromBlastocysts: z.number().min(0).optional(),
}).refine((data) => {
    // basic validation: damaged <= injected
    if (data.damagedOrDegeneratedAtIcsi !== undefined && data.oocytesInjected !== undefined) {
        return data.damagedOrDegeneratedAtIcsi <= data.oocytesInjected;
    }
    return true;
}, {
    message: "Damaged oocytes cannot exceed total injected.",
    path: ["damagedOrDegeneratedAtIcsi"],
});

type FormData = z.infer<typeof formSchema>;

export function DataEntryForm() {
    const [success, setSuccess] = useState(false);
    const { control, handleSubmit, formState: { errors }, reset } = useForm<FormData>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            type: 'MONTHLY',
        }
    });

    const onSubmit = async (data: FormData) => {
        try {
            const record: RawCountRecord = {
                ...data,
                timestamp: Date.now(),
            };

            await db.records.put(record);
            setSuccess(true);
            setTimeout(() => setSuccess(false), 3000);
            reset({ id: '', type: 'MONTHLY' });
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <Stack>
            <Title order={2}>Manual Data Entry</Title>
            <form onSubmit={handleSubmit(onSubmit)}>
                <Stack gap="xl">
                    <Fieldset legend="Record Information">
                        <Group grow>
                            <Controller
                                name="id"
                                control={control}
                                render={({ field }) => (
                                    <TextInput
                                        label="Period ID"
                                        description="e.g., 2026-03 or 2026"
                                        placeholder="YYYY-MM"
                                        error={errors.id?.message}
                                        {...field}
                                    />
                                )}
                            />
                            <Controller
                                name="type"
                                control={control}
                                render={({ field }) => (
                                    <Select
                                        label="Period Type"
                                        data={['MONTHLY', 'ANNUAL']}
                                        error={errors.type?.message}
                                        {...field}
                                    />
                                )}
                            />
                        </Group>
                    </Fieldset>

                    <Fieldset legend="Oocytes & ICSI">
                        <Group grow align="flex-start">
                            <Controller name="folliclesOnTriggerDay" control={control} render={({ field }) => <NumberInput label="Follicles (Trigger Day)" {...field} />} />
                            <Controller name="oocytesRetrieved" control={control} render={({ field }) => <NumberInput label="Oocytes Retrieved" {...field} />} />
                            <Controller name="cocsRetrieved" control={control} render={({ field }) => <NumberInput label="COCs Retrieved" {...field} />} />
                        </Group>
                        <Group grow align="flex-start" mt="md">
                            <Controller name="miiAtIcsi" control={control} render={({ field }) => <NumberInput label="MII at ICSI" {...field} />} />
                            <Controller name="oocytesInjected" control={control} render={({ field }) => <NumberInput label="Oocytes Injected" {...field} />} />
                            <Controller name="damagedOrDegeneratedAtIcsi" control={control} render={({ field }) => <NumberInput label="Damaged at ICSI" error={errors.damagedOrDegeneratedAtIcsi?.message} {...field} />} />
                        </Group>
                        <Group grow align="flex-start" mt="md">
                            <Controller name="normallyFertilized2pn2pbIcsi" control={control} render={({ field }) => <NumberInput label="2PN+2PB (ICSI)" {...field} />} />
                            <Controller name="onePnIcsi" control={control} render={({ field }) => <NumberInput label="1PN (ICSI)" {...field} />} />
                        </Group>
                    </Fieldset>

                    <Fieldset legend="IVF">
                        <Group grow align="flex-start">
                            <Controller name="cocsInseminated" control={control} render={({ field }) => <NumberInput label="COCs Inseminated" {...field} />} />
                            <Controller name="normallyFertilized2pn2pbIvf" control={control} render={({ field }) => <NumberInput label="2PN+2PB (IVF)" {...field} />} />
                            <Controller name="onePnIvf" control={control} render={({ field }) => <NumberInput label="1PN (IVF)" {...field} />} />
                        </Group>
                        <Group grow align="flex-start" mt="md">
                            <Controller name="stimulatedIvfCycles" control={control} render={({ field }) => <NumberInput label="Stimulated IVF Cycles" {...field} />} />
                            <Controller name="ivfCyclesNoFertilization" control={control} render={({ field }) => <NumberInput label="0PN Cycles (Failed Fert)" {...field} />} />
                        </Group>
                    </Fieldset>

                    <Fieldset legend="Embryo Development">
                        <Group grow align="flex-start">
                            <Controller name="normallyFertilizedDay1" control={control} render={({ field }) => <NumberInput label="Normally Fertilized (All D1)" {...field} />} />
                            <Controller name="cleavedDay2" control={control} render={({ field }) => <NumberInput label="Cleaved (D2)" {...field} />} />
                            <Controller name="fourCellDay2" control={control} render={({ field }) => <NumberInput label="4-cell (D2)" {...field} />} />
                        </Group>
                        <Group grow align="flex-start" mt="md">
                            <Controller name="eightCellDay3" control={control} render={({ field }) => <NumberInput label="8-cell (D3)" {...field} />} />
                            <Controller name="blastocystsDay5" control={control} render={({ field }) => <NumberInput label="Blastocysts (D5)" {...field} />} />
                            <Controller name="goodQualityBlastocystsDay5" control={control} render={({ field }) => <NumberInput label="Good Blastocysts (D5)" {...field} />} />
                        </Group>
                    </Fieldset>

                    <Fieldset legend="Cryo & PGT">
                        <Group grow align="flex-start">
                            <Controller name="warmed" control={control} render={({ field }) => <NumberInput label="Blastocysts Warmed" {...field} />} />
                            <Controller name="intactAfterWarming" control={control} render={({ field }) => <NumberInput label="Intact After Warming" {...field} />} />
                        </Group>
                        <Group grow align="flex-start" mt="md">
                            <Controller name="biopsiesPerformed" control={control} render={({ field }) => <NumberInput label="Biopsies Performed" {...field} />} />
                            <Controller name="biopsiesWithDnaDetected" control={control} render={({ field }) => <NumberInput label="DNA Detected" {...field} />} />
                        </Group>
                    </Fieldset>

                    <Fieldset legend="Implantation">
                        <Group grow align="flex-start">
                            <Controller name="cleavageEmbryosTransferred" control={control} render={({ field }) => <NumberInput label="Cleavage Embryos Transferred" {...field} />} />
                            <Controller name="sacsFromCleavage" control={control} render={({ field }) => <NumberInput label="Sacs (Cleavage)" {...field} />} />
                        </Group>
                        <Group grow align="flex-start" mt="md">
                            <Controller name="blastocystsTransferred" control={control} render={({ field }) => <NumberInput label="Blastocysts Transferred" {...field} />} />
                            <Controller name="sacsFromBlastocysts" control={control} render={({ field }) => <NumberInput label="Sacs (Blastocyst)" {...field} />} />
                        </Group>
                    </Fieldset>

                    <Button type="submit" size="xl">Save Records</Button>

                    {success && (
                        <Notification icon={<IconCheck size="1.2rem" />} color="teal" title="Data saved successfully" onClose={() => setSuccess(false)}>
                            Records have been added to the local database.
                        </Notification>
                    )}
                </Stack>
            </form>
        </Stack>
    );
}
