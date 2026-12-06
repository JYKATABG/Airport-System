import { ApiError } from '../types/api.types';

export function formatApiError(err: unknown, fallback = 'An unexpected error occurred.'): string {
    if (err instanceof ApiError) {
        let details: unknown = err.details;

        if (typeof details === 'string') {
            const trimmed = details.trim();
            if (!trimmed) return fallback;

            if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
                try {
                    details = JSON.parse(trimmed) as unknown;
                } catch {
                    return trimmed;
                }
            } else {
                return trimmed;
            }
        }

        if (typeof details === 'object' && details !== null) {
            const obj = details as {
                errors?: Record<string, string[] | string>;
                message?: unknown;
                title?: unknown;
            };

            if (obj.errors && typeof obj.errors === 'object') {
                const messages = Object.values(obj.errors)
                    .flatMap((val) => (Array.isArray(val) ? val : [val]))
                    .map((m) => String(m).trim())
                    .filter(Boolean);

                if (messages.length > 0) {
                    return messages.join(' • ');
                }
            }

            if (typeof obj.message === 'string' && obj.message.trim()) {
                return obj.message.trim();
            }

            if (typeof obj.title === 'string' && obj.title.trim()) {
                return obj.title.trim();
            }
        }

        if (err.message && !err.message.startsWith('HTTP ')) {
            return err.message;
        }
    }

    if (err instanceof Error && err.message.trim()) {
        return err.message.trim();
    }

    return fallback;
}