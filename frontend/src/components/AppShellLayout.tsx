import { useState } from 'react';
import {
    AppShell,
    Badge,
    Burger,
    Button,
    Group,
    Modal,
    NavLink,
    Text,
    Textarea,
    Title,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
    IconCalendarTime,
    IconKey,
    IconLogout,
    IconPlane,
    IconTicket,
    IconTool,
} from '@tabler/icons-react';
import { NavLink as RouterNavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function AppShellLayout() {
    const [opened, { toggle, close }] = useDisclosure();
    const [tokenModalOpened, { open: openTokenModal, close: closeTokenModal }] = useDisclosure(false);
    const [tokenInput, setTokenInput] = useState('');
    const { role, isAuthenticated, setToken, logout } = useAuth();
    const location = useLocation();

    const handleSaveToken = () => {
        const trimmed = tokenInput.trim();
        if (trimmed) {
            setToken(trimmed);
            setTokenInput('');
            closeTokenModal();
        }
    };

    return (
        <AppShell
            header={{ height: 60 }}
            navbar={{ width: 250, breakpoint: 'sm', collapsed: { mobile: !opened } }}
            padding="md"
        >
            <AppShell.Header>
                <Group h="100%" px="md" justify="space-between">
                    <Group>
                        <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
                        <IconPlane size={24} />
                        <Title order={4}>Airport System</Title>
                    </Group>

                    <Group gap="xs">
                        <Badge
                            color={role === 'Admin' ? 'blue' : role === 'User' ? 'teal' : 'gray'}
                            variant="light"
                        >
                            Роля: {role}
                        </Badge>

                        <Button
                            size="xs"
                            variant="light"
                            leftSection={<IconKey size={14} />}
                            onClick={openTokenModal}
                        >
                            {isAuthenticated ? 'Смени JWT' : 'Въведи JWT'}
                        </Button>

                        {isAuthenticated && (
                            <Button
                                size="xs"
                                variant="subtle"
                                color="red"
                                leftSection={<IconLogout size={14} />}
                                onClick={logout}
                            >
                                Изход
                            </Button>
                        )}
                    </Group>
                </Group>
            </AppShell.Header>

            <AppShell.Navbar p="xs">
                <NavLink
                    component={RouterNavLink}
                    to="/aircrafts"
                    label="Самолети"
                    leftSection={<IconPlane size={18} />}
                    active={location.pathname.startsWith('/aircrafts')}
                    onClick={close}
                />
                <NavLink
                    component={RouterNavLink}
                    to="/flights"
                    label="Полети (скоро)"
                    leftSection={<IconCalendarTime size={18} />}
                    disabled
                />
                <NavLink
                    component={RouterNavLink}
                    to="/maintenance"
                    label="Поддръжка (скоро)"
                    leftSection={<IconTool size={18} />}
                    disabled
                />
                <NavLink
                    component={RouterNavLink}
                    to="/tickets"
                    label="Билети (скоро)"
                    leftSection={<IconTicket size={18} />}
                    disabled
                />
            </AppShell.Navbar>

            <AppShell.Main>
                <Outlet />
            </AppShell.Main>

            <Modal
                opened={tokenModalOpened}
                onClose={closeTokenModal}
                title="JWT токен за API заявки"
                centered
            >
                <Text size="xs" c="dimmed" mb="xs">
                    Постави Bearer токена от /api/Auth/login, за да тестваш заявки с роля User или Admin.
                </Text>
                <Textarea
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                    minRows={4}
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.currentTarget.value)}
                />
                <Group justify="flex-end" mt="md">
                    <Button variant="default" onClick={closeTokenModal}>
                        Отказ
                    </Button>
                    <Button onClick={handleSaveToken}>Запази</Button>
                </Group>
            </Modal>
        </AppShell>
    );
}