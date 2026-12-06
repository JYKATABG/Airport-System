import { Button, Group, Modal, Text } from '@mantine/core';

interface ConfirmModalProps {
    opened: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    loading?: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export function ConfirmModal({
    opened,
    title,
    message,
    confirmLabel = 'Изтрий',
    loading = false,
    onClose,
    onConfirm,
}: ConfirmModalProps) {
    return (
        <Modal opened={opened} onClose={onClose} title={title} centered>
            <Text size="sm" c="dimmed" mb="lg">
                {message}
            </Text>
            <Group justify="flex-end">
                <Button variant="default" onClick={onClose} disabled={loading}>
                    Отказ
                </Button>
                <Button color="red" onClick={onConfirm} loading={loading}>
                    {confirmLabel}
                </Button>
            </Group>
        </Modal>
    );
}