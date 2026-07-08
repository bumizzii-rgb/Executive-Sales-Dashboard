import { useQuery, type QueryKey } from "@tanstack/react-query";

export interface GoogleSheetsQueryResult<T> {
  data: T;
  isLoading: boolean;
  isError: boolean;
  /** Passthrough for components that already support a Retry button (DataTable, TrendLineChart, SalesByDepartmentCard, CategoryBarChart, ...). */
  refetch: () => void;
}

/**
 * The one place every Google-Sheets-backed hook in src/hooks/ builds its
 * `{ data, isLoading, isError, refetch }` result — so every page gets the
 * exact same loading/error contract (and can plug straight into the
 * existing Skeleton/ErrorState components) without each hook file
 * reimplementing the React Query wiring by hand.
 *
 * `defaultValue` is what renders while loading or on error, so pages never
 * need an `undefined` check — they already render `data.map(...)` etc.
 * unconditionally today.
 */
export function useGoogleSheetsQuery<T>(
  queryKey: QueryKey,
  queryFn: () => Promise<T>,
  defaultValue: T
): GoogleSheetsQueryResult<T> {
  const query = useQuery({ queryKey, queryFn });

  return {
    data: query.data ?? defaultValue,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: () => {
      void query.refetch();
    },
  };
}
