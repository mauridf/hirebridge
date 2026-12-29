"use client";

import * as React from "react";
import { ApiException } from "@/lib/api";

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiException) {
    return error.error.detail ?? error.error.title ?? "Erro inesperado";
  }
  if (error instanceof Error && error.message) return error.message;
  return "Erro inesperado";
}

export interface AdminDataState<T> {
  data: T | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  reload: () => void;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
}

/**
 * Hook simples para carregar dados do admin com estados de loading/erro e reload.
 * Mantém os dados anteriores durante um reload manual (refreshing) para evitar flicker.
 */
export function useAdminData<T>(
  loader: () => Promise<T>,
  deps: React.DependencyList
): AdminDataState<T> {
  const [data, setData] = React.useState<T | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  const loaderRef = React.useRef(loader);
  const dataRef = React.useRef<T | null>(null);
  const requestIdRef = React.useRef(0);

  React.useEffect(() => {
    loaderRef.current = loader;
    dataRef.current = data;
  });

  React.useEffect(() => {
    let cancelled = false;
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    const run = async () => {
      // Aguarda um microtask para não atualizar estado de forma síncrona no efeito.
      await Promise.resolve();
      if (cancelled || requestIdRef.current !== requestId) return;
      if (dataRef.current !== null) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const result = await loaderRef.current();
        if (cancelled || requestIdRef.current !== requestId) return;
        setData(result);
        setLoading(false);
        setRefreshing(false);
      } catch (err: unknown) {
        if (cancelled || requestIdRef.current !== requestId) return;
        setError(getErrorMessage(err));
        setLoading(false);
        setRefreshing(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = React.useCallback(() => setTick((value) => value + 1), []);

  return { data, loading, refreshing, error, reload, setData };
}

export function useDebouncedValue<T>(value: T, delayMs = 350): T {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

/**
 * Paginação que volta automaticamente para a página 1 quando os filtros mudam,
 * sem precisar de efeitos com setState.
 */
export function useFilteredPage(filterKey: string): [number, (page: number) => void] {
  const [state, setState] = React.useState<{ key: string; page: number }>({
    key: filterKey,
    page: 1,
  });
  const page = state.key === filterKey ? state.page : 1;
  const setPage = React.useCallback(
    (next: number) => {
      setState({ key: filterKey, page: Math.max(1, Math.round(next)) });
    },
    [filterKey]
  );
  return [page, setPage];
}
