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
            email: (v) => (!v.trim() ? 'Please enter an email address.' : null),
            password: (v) => (!v ? 'Please enter a password.' : null),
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
                    return 'Username must be between 3 and 50 characters.';
                }
                return null;
            },
            email: (v) =>
                !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
                    ? 'Please enter a valid email address.'
                    : null,
            password: (v) =>
                v.length < 6 || v.length > 100
                    ? 'Password must be between 6 and 100 characters.'
                    : null,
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
                title: 'Signed In',
                message: 'You have signed in to your account.',
                color: 'green',
            });
            navigate('/aircrafts', { replace: true });
        } catch (err) {
            const msg =
                err instanceof ApiError && err.status === 401
                    ? 'Invalid email or password.'
                    : err instanceof Error
                        ? err.message
                        : 'An error occurred while signing in.';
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
                title: 'Account Created',
                message: 'Your account has been created and you are now signed in.',
                color: 'green',
            });
            navigate('/aircrafts', { replace: true });
        } catch (err) {
            const msg =
                err instanceof ApiError && err.status === 409
                    ? typeof err.details === 'string' && err.details
                        ? err.details
                        : 'The username or email address is already in use.'
                    : err instanceof Error
                        ? err.message
                        : 'An error occurred while creating your account.';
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
                        <Title order={3}>Airport System Access</Title>
                        <Text size="sm" c="dimmed">
                            Sign in to your account or create a new profile.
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
                                Sign In
                            </Tabs.Tab>
                            <Tabs.Tab value="register" leftSection={<IconUserPlus size={16} />}>
                                Register
                            </Tabs.Tab>
                        </Tabs.List>

                        {errorMessage && (
                            <Alert
                                mt="md"
                                icon={<IconAlertCircle size={16} />}
                                color="red"
                                title="Error"
                            >
                                {errorMessage}
                            </Alert>
                        )}

                        <Tabs.Panel value="login" pt="md">
                            <form onSubmit={loginForm.onSubmit(handleLogin)}>
                                <Stack gap="sm">
                                    <TextInput
                                        label="Email"
                                        placeholder="pilot@example.com"
                                        required
                                        {...loginForm.getInputProps('email')}
                                    />
                                    <PasswordInput
                                        label="Password"
                                        placeholder="••••••••"
                                        required
                                        {...loginForm.getInputProps('password')}
                                    />
                                    <Button type="submit" mt="xs" loading={submitting}>
                                        Sign In
                                    </Button>
                                </Stack>
                            </form>
                        </Tabs.Panel>

                        <Tabs.Panel value="register" pt="md">
                            <form onSubmit={registerForm.onSubmit(handleRegister)}>
                                <Stack gap="sm">
                                    <TextInput
                                        label="Username"
                                        placeholder="jykata"
                                        required
                                        {...registerForm.getInputProps('username')}
                                    />
                                    <TextInput
                                        label="Email"
                                        placeholder="jykata@example.com"
                                        required
                                        {...registerForm.getInputProps('email')}
                                    />
                                    <PasswordInput
                                        label="Password"
                                        placeholder="At least 6 characters"
                                        required
                                        {...registerForm.getInputProps('password')}
                                    />
                                    <Button type="submit" mt="xs" loading={submitting}>
                                        Create Account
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