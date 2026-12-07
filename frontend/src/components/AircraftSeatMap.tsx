// src/components/AircraftSeatMap.tsx
import { useMemo } from 'react';
import {
    Badge,
    Box,
    Group,
    Paper,
    Stack,
    Text,
    UnstyledButton,
    useComputedColorScheme,
} from '@mantine/core';
import { IconArmchair, IconPlaneDeparture } from '@tabler/icons-react';

export interface AircraftSeatMapProps {
    rows?: number;
    occupiedSeats: string[];
    selectedSeat?: string;
    onSelectSeat?: (seatNumber: string) => void;
    disabled?: boolean;
    readOnly?: boolean;
}

const LEFT_COLUMNS = ['A', 'B', 'C'] as const;
const RIGHT_COLUMNS = ['D', 'E', 'F'] as const;

export function AircraftSeatMap({
    rows = 12,
    occupiedSeats,
    selectedSeat = '',
    onSelectSeat,
    disabled = false,
    readOnly = false,
}: AircraftSeatMapProps) {
    const computedColorScheme = useComputedColorScheme('light', {
        getInitialValueInEffect: true,
    });
    const isDark = computedColorScheme === 'dark';

    const occupiedSet = useMemo(() => {
        return new Set(occupiedSeats.map((s) => s.trim().toUpperCase()));
    }, [occupiedSeats]);

    const normalizedSelected = readOnly ? '' : selectedSeat.trim().toUpperCase();

    const rowNumbers = useMemo(
        () => Array.from({ length: rows }, (_, idx) => idx + 1),
        [rows]
    );

    const renderSeatButton = (row: number, col: string) => {
        const seatCode = `${row}${col}`;
        const isOccupied = occupiedSet.has(seatCode);
        const isSelected = normalizedSelected === seatCode;
        const isInteractive = !disabled && !readOnly && !isOccupied && Boolean(onSelectSeat);

        let bg = isDark ? 'var(--mantine-color-dark-5)' : 'var(--mantine-color-gray-1)';
        let borderColor = isDark
            ? 'var(--mantine-color-dark-3)'
            : 'var(--mantine-color-gray-3)';
        let textColor = isDark
            ? 'var(--mantine-color-gray-2)'
            : 'var(--mantine-color-dark-8)';
        let cursor: React.CSSProperties['cursor'] = isInteractive
            ? 'pointer'
            : isOccupied
                ? 'not-allowed'
                : 'default';

        if (isOccupied) {
            bg = isDark
                ? 'rgba(250, 82, 82, 0.16)'
                : 'var(--mantine-color-red-0)';
            borderColor = isDark
                ? 'rgba(250, 82, 82, 0.4)'
                : 'var(--mantine-color-red-3)';
            textColor = isDark
                ? 'var(--mantine-color-red-3)'
                : 'var(--mantine-color-red-7)';
        } else if (isSelected) {
            bg = 'var(--mantine-color-blue-6)';
            borderColor = 'var(--mantine-color-blue-7)';
            textColor = '#ffffff';
        }

        return (
            <UnstyledButton
                key={seatCode}
                type="button"
                disabled={!isInteractive}
                onClick={() => isInteractive && onSelectSeat?.(seatCode)}
                title={
                    isOccupied
                        ? `Seat ${seatCode} — Occupied`
                        : `Seat ${seatCode} — Available`
                }
                style={{
                    width: 42,
                    height: 42,
                    borderRadius: 10,
                    backgroundColor: bg,
                    border: `1.5px solid ${borderColor}`,
                    color: textColor,
                    cursor,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 1,
                    transition:
                        'transform 130ms ease, background-color 140ms ease, border-color 140ms ease',
                    transform: isSelected ? 'translateY(-2px)' : 'none',
                    opacity: isOccupied ? 0.75 : 1,
                }}
            >
                <IconArmchair size={14} stroke={1.9} />
                <Text size="10px" fw={700} lh={1}>
                    {seatCode}
                </Text>
            </UnstyledButton>
        );
    };

    return (
        <Stack gap="sm">
            {/* Легенда */}
            <Group justify="space-between" wrap="wrap" gap="xs">
                <Group gap="md">
                    <Group gap={6}>
                        <Box
                            w={14}
                            h={14}
                            style={{
                                borderRadius: 4,
                                backgroundColor: isDark
                                    ? 'var(--mantine-color-dark-5)'
                                    : 'var(--mantine-color-gray-1)',
                                border: `1.5px solid ${isDark ? 'var(--mantine-color-dark-3)' : 'var(--mantine-color-gray-3)'
                                    }`,
                            }}
                        />
                        <Text size="xs" c="dimmed">
                            Available
                        </Text>
                    </Group>

                    {!readOnly && (
                        <Group gap={6}>
                            <Box
                                w={14}
                                h={14}
                                style={{
                                    borderRadius: 4,
                                    backgroundColor: 'var(--mantine-color-blue-6)',
                                }}
                            />
                            <Text size="xs" c="dimmed">
                                Selected
                            </Text>
                        </Group>
                    )}

                    <Group gap={6}>
                        <Box
                            w={14}
                            h={14}
                            style={{
                                borderRadius: 4,
                                backgroundColor: isDark
                                    ? 'rgba(250, 82, 82, 0.25)'
                                    : 'var(--mantine-color-red-1)',
                                border: `1.5px solid ${isDark ? 'rgba(250, 82, 82, 0.5)' : 'var(--mantine-color-red-3)'
                                    }`,
                            }}
                        />
                        <Text size="xs" c="dimmed">
                            Occupied
                        </Text>
                    </Group>
                </Group>

                {readOnly ? (
                    <Badge variant="light" color="gray" size="sm">
                        Read-only view
                    </Badge>
                ) : (
                    <Badge variant="light" color={normalizedSelected ? 'blue' : 'gray'} size="sm">
                        {normalizedSelected ? `Seat: ${normalizedSelected}` : 'No seat selected'}
                    </Badge>
                )}
            </Group>

            {/* Корпус на кабината */}
            <Paper
                withBorder
                radius={20}
                p="md"
                style={{
                    backgroundColor: isDark
                        ? 'var(--mantine-color-dark-7)'
                        : 'var(--mantine-color-gray-0)',
                    maxHeight: 380,
                    overflowY: 'auto',
                }}
            >
                <Stack gap="xs" align="center">
                    {/* Нос на самолета */}
                    <Group gap={6} mb={4}>
                        <IconPlaneDeparture size={16} color="var(--mantine-color-blue-6)" />
                        <Text size="11px" fw={700} tt="uppercase" c="dimmed">
                            Front of Aircraft · Aisle Center
                        </Text>
                    </Group>

                    {/* Букви на колоните */}
                    <Group gap={6} justify="center">
                        {LEFT_COLUMNS.map((col) => (
                            <Text key={col} w={42} ta="center" size="xs" fw={700} c="dimmed">
                                {col}
                            </Text>
                        ))}
                        <Box w={22} />
                        {RIGHT_COLUMNS.map((col) => (
                            <Text key={col} w={42} ta="center" size="xs" fw={700} c="dimmed">
                                {col}
                            </Text>
                        ))}
                    </Group>

                    {/* Редове */}
                    {rowNumbers.map((row) => (
                        <Group key={row} gap={6} justify="center" wrap="nowrap">
                            {LEFT_COLUMNS.map((col) => renderSeatButton(row, col))}

                            <Text
                                w={22}
                                ta="center"
                                size="11px"
                                fw={700}
                                c="dimmed"
                                style={{ userSelect: 'none' }}
                            >
                                {row}
                            </Text>

                            {RIGHT_COLUMNS.map((col) => renderSeatButton(row, col))}
                        </Group>
                    ))}
                </Stack>
            </Paper>
        </Stack>
    );
}