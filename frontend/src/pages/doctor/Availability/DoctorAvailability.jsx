import { useState } from 'react';
import {
    Group, Text, Paper, Stack, Badge, RingProgress,
    SimpleGrid, UnstyledButton, Divider, ThemeIcon, Button,
} from '@mantine/core';
import {
    IconCircleCheck,
    IconClockCheck,
} from '@tabler/icons-react';
import styles from './DoctorAvailability.module.css';
import { AVAILABILITY_CONFIG } from '../../../utils/statusConfig';

// Ring color shifts from green → yellow → red based on load percentage
function loadColor(pct) {
    if (pct >= 90) return 'red';
    if (pct >= 70) return 'orange';
    return 'blue';
}

export default function DoctorAvailability() {
    // TODO: load from backend (GET /doctor/availability/today/)
    const [availability, setAvailability] = useState('offline');
    const [isCheckedIn, setIsCheckedIn] = useState(false);
    const [checkInTime, setCheckInTime]  = useState(null);

    // TODO: replace with real patient counts from backend
    const currentLoad = 5;
    const maxLoad     = 10;
    const loadPct     = maxLoad > 0 ? Math.round((currentLoad / maxLoad) * 100) : 0;

    const handleCheckIn = () => {
        setIsCheckedIn(true);
        setCheckInTime(new Date());
        // TODO: POST /doctor/availability/check-in/
    };

    const handleStatusChange = (key) => {
        setAvailability(key);
        // TODO: PATCH /doctor/availability/today/ { status: key }
    };

    const currentConfig = AVAILABILITY_CONFIG[availability] ?? AVAILABILITY_CONFIG.offline;
    const CurrentIcon   = currentConfig.icon;

    return (
        <Stack gap="lg">

            {/* 1. Check-in Banner */}
            <Paper withBorder radius="md" p="lg" className={styles.checkinBanner}>
                <Group justify="space-between" align="center" wrap="nowrap">
                    <Stack gap={2}>
                        <Text fw={700} size="lg">Today&apos;s Shift</Text>
                        <Text size="sm">
                            {isCheckedIn
                                ? `Checked in at ${checkInTime?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                                : 'Not yet checked in for today. Check in to start your shift.'}
                        </Text>
                    </Stack>

                    {isCheckedIn ? (
                        <Group gap="xs" className={styles.checkedInState}>
                            <ThemeIcon color="blue" variant="light" size="md" radius="xl">
                                <IconCircleCheck size={16} />
                            </ThemeIcon>
                            <Text fw={600} c="blue" size="sm">Checked In</Text>
                        </Group>
                    ) : (
                        <Button
                            leftSection={<IconClockCheck size={16} />}
                            color="blue"
                            onClick={handleCheckIn}
                            className={styles.checkinButton}
                        >
                            Check In for Today
                        </Button>
                    )}
                </Group>
            </Paper>

            {/* 2. Current Status + Patient Load */}
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">

                {/* Current status */}
                <Paper withBorder radius="md" p="lg">
                    <Stack gap="sm">
                        <Text size="xs" fw={700} tt="uppercase">Current Status</Text>
                        <Group gap="md" align="center">
                            <ThemeIcon
                                color={currentConfig.color}
                                variant="light"
                                size={56}
                                radius="xl"
                            >
                                <CurrentIcon size={28} />
                            </ThemeIcon>
                            <Stack gap={2}>
                                <Badge
                                    color={currentConfig.color}
                                    size="xl"
                                    variant="filled"
                                    radius="sm"
                                    tt="none"
                                    fw={700}
                                >
                                    {currentConfig.label}
                                </Badge>
                                <Text size="xs" c="dimmed">
                                    {availability === 'available' && 'Accepting new patients'}
                                    {availability === 'busy'      && 'High load — avoid new assignments'}
                                    {availability === 'on_break'  && 'Temporarily unavailable'}
                                    {availability === 'offline'   && 'Not in office today'}
                                </Text>
                            </Stack>
                        </Group>
                    </Stack>
                </Paper>

                {/* Patient load */}
                <Paper withBorder radius="md" p="lg">
                    <Stack gap="sm">
                        <Text size="xs" fw={700} tt="uppercase">Patient Load</Text>
                        <Group gap="md" align="center">
                            <RingProgress
                                size={100}
                                thickness={10}
                                roundCaps
                                sections={[{ value: loadPct, color: loadColor(loadPct) }]}
                                label={
                                    <Text fw={800} ta="center" size="md">
                                        {loadPct}%
                                    </Text>
                                }
                            />
                            <Stack gap={4}>
                                <Text fw={700} size="xl">{currentLoad} / {maxLoad}</Text>
                                <Text size="xs" c="dimmed">patients assigned</Text>
                                {loadPct >= 90 && (
                                    <Badge color="red" variant="light" size="sm">Full Capacity</Badge>
                                )}
                                {loadPct >= 70 && loadPct < 90 && (
                                    <Badge color="orange" variant="light" size="sm">High Load</Badge>
                                )}
                            </Stack>
                        </Group>
                    </Stack>
                </Paper>

            </SimpleGrid>

            {/* 3. Status Selector */}
            <Paper withBorder radius="md" p="lg">
                <Stack gap="md">
                    <Stack gap={2}>
                        <Text size="xs" fw={700} tt="uppercase">Change Status</Text>
                        <Text size="sm" c="dimmed">Select your current availability for nurses assigning patients.</Text>
                    </Stack>
                    <Divider />
                    <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
                        {Object.entries(AVAILABILITY_CONFIG).map(([key, item]) => {
                            const isActive  = availability === key;
                            const Icon      = item.icon;
                            return (
                                <UnstyledButton
                                    key={key}
                                    onClick={() => handleStatusChange(key)}
                                    className={styles.statusTile}
                                    aria-pressed={isActive}
                                    aria-label={`Set status to ${item.label}`}
                                    style={{
                                        borderColor: isActive
                                            ? `var(--mantine-color-${item.color}-5)`
                                            : undefined,
                                        '--tile-bg': isActive
                                            ? `var(--mantine-color-${item.color}-0)`
                                            : undefined,
                                    }}
                                    data-active={isActive || undefined}
                                >
                                    <Stack align="center" gap="xs" py="sm">
                                        <ThemeIcon
                                            color={item.color}
                                            variant={isActive ? 'filled' : 'light'}
                                            size={48}
                                            radius="xl"
                                        >
                                            <Icon size={24} />
                                        </ThemeIcon>
                                        <Text
                                            size="sm"
                                            fw={700}
                                            ta="center"
                                            c={isActive && item.color !== 'gray' ? item.color : 'var(--mantine-color-text)'}
                                        >
                                            {item.label}
                                        </Text>
                                        {isActive && (
                                            <Badge
                                                size="xs"
                                                color={item.color === 'gray' ? 'dark' : item.color}
                                                variant="filled"
                                            >
                                                Active
                                            </Badge>
                                        )}
                                    </Stack>
                                </UnstyledButton>
                            );
                        })}
                    </SimpleGrid>
                </Stack>
            </Paper>

        </Stack>
    );
}
