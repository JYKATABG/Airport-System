import { useState } from 'react';
import {
    Alert,
    Button,
    Center,
    Paper,
    PasswordInput,
    Stack,
    Tabs,
    Text,
    TextInput,
    Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { IconAlertCircle, IconLogin, IconUserPlus } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../auth/AuthContext';
import { ApiError } from '../../../types/api.types';

export function AuthPage() {
    const { login, register } = useAuth();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<string | null>('login');
    const [submitting, setSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const loginForm = useForm({
        initialValues: {
            email: '',
            password: '',
        },
        validate: {
            email: (v) => (!v.trim() ? 'Въведете имейл адрес.' : null),
            password: (v) => (!v ? 'Въведете парола.' : null),
        },
    });

    const registerForm = useForm({
        initialValues: {
            username: '',
            email: '',
            password: '',
        },
        validate: {
            username: (v) => {
                const trimmed = v.trim();
                if (trimmed.length < 3 || trimmed.length > 50) {
                    return 'Потребителското име трябва да е между 3 и 50 символа.';
                }
                return null;
            },
            email: (v) =>
                !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? 'Въведете валиден имейл.' : null,
            password: (v) =>
                v.length < 6 || v.length > 100 ? 'Паролата трябва да е между 6 и 100 символа.' : null,
        },
    });

    const handleLogin = async (values: typeof loginForm.values) => {
        setSubmitting(true);
        setErrorMessage(null);
        try {
            await login({
                email: values.email.trim(),
                password: values.password,
            });
            notifications.show({
                title: 'Успешен вход',
                message: 'Влязохте в системата.',
                color: 'green',
            });
            navigate('/aircrafts', { replace: true });
        } catch (err) {
            const msg =
                err instanceof ApiError && err.status === 401
                    ? 'Невалиден имейл или парола.'
                    : err instanceof Error
                        ? err.message
                        : 'Възникна грешка при вход.';
            setErrorMessage(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const handleRegister = async (values: typeof registerForm.values) => {
        setSubmitting(true);
        setErrorMessage(null);
        try {
            await register({
                username: values.username.trim(),
                email: values.email.trim(),
                password: values.password,
            });
            notifications.show({
                title: 'Успешна регистрация',
                message: 'Профилът е създаден и сте влезли в системата.',
                color: 'green',
            });
            navigate('/aircrafts', { replace: true });
        } catch (err) {
            const msg =
                err instanceof ApiError && err.status === 409
                    ? typeof err.details === 'string' && err.details
                        ? err.details
                        : 'Потребителското име или имейлът вече се използват.'
                    : err instanceof Error
                        ? err.message
                        : 'Възникна грешка при регистрация.';
            setErrorMessage(msg);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Center mih="75vh" px="md">
            <Paper withBorder shadow="sm" p="lg" radius="md" w="100%" maw={430}>
                <Stack gap="md">
                    <div>
                        <Title order={3}>Достъп до Airport System</Title>
                        <Text size="sm" c="dimmed">
                            Влезте с акаунта си или създайте нов профил.
                        </Text>
                    </div>

                    <Tabs
                        value={activeTab}
                        onChange={(val) => {
                            setErrorMessage(null);
                            setActiveTab(val);
                        }}
                    >
                        <Tabs.List grow>
                            <Tabs.Tab value="login" leftSection={<IconLogin size={16} />}>
                                Вход
                            </Tabs.Tab>
                            <Tabs.Tab value="register" leftSection={<IconUserPlus size={16} />}>
                                Регистрация
                            </Tabs.Tab>
                        </Tabs.List>

                        {errorMessage && (
                            <Alert
                                mt="md"
                                icon={<IconAlertCircle size={16} />}
                                color="red"
                                title="Грешка"
                            >
                                {errorMessage}
                            </Alert>
                        )}

                        <Tabs.Panel value="login" pt="md">
                            <form onSubmit={loginForm.onSubmit(handleLogin)}>
                                <Stack gap="sm">
                                    <TextInput
                                        label="Имейл"
                                        placeholder="pilot@example.com"
                                        required
                                        {...loginForm.getInputProps('email')}
                                    />
                                    <PasswordInput
                                        label="Парола"
                                        placeholder="••••••••"
                                        required
                                        {...loginForm.getInputProps('password')}
                                    />
                                    <Button type="submit" mt="xs" loading={submitting}>
                                        Вход
                                    </Button>
                                </Stack>
                            </form>
                        </Tabs.Panel>

                        <Tabs.Panel value="register" pt="md">
                            <form onSubmit={registerForm.onSubmit(handleRegister)}>
                                <Stack gap="sm">
                                    <TextInput
                                        label="Потребителско име"
                                        placeholder="jykata"
                                        required
                                        {...registerForm.getInputProps('username')}
                                    />
                                    <TextInput
                                        label="Имейл"
                                        placeholder="jykata@example.com"
                                        required
                                        {...registerForm.getInputProps('email')}
                                    />
                                    <PasswordInput
                                        label="Парола"
                                        placeholder="Минимум 6 символа"
                                        required
                                        {...registerForm.getInputProps('password')}
                                    />
                                    <Button type="submit" mt="xs" loading={submitting}>
                                        Създай акаунт
                                    </Button>
                                </Stack>
                            </form>
                        </Tabs.Panel>
                    </Tabs>
                </Stack>
            </Paper>
        </Center>
    );
}