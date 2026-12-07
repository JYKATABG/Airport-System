// src/hooks/usePagination.ts
import { useEffect, useMemo, useState } from 'react';

export function usePagination<T>(
    items: T[],
    pageSize = 6,
    resetDeps: ReadonlyArray<unknown> = []
) {
    const [page, setPage] = useState(1);

    const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

    useEffect(() => {
        setPage(1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, resetDeps);

    useEffect(() => {
        if (page > totalPages) {
            setPage(totalPages);
        }
    }, [page, totalPages]);

    const paginatedItems = useMemo(() => {
        const start = (page - 1) * pageSize;
        return items.slice(start, start + pageSize);
    }, [items, page, pageSize]);

    return {
        page,
        setPage,
        pageSize,
        totalPages,
        paginatedItems,
        totalItems: items.length,
    };
}