import { useMemo } from 'react';
import { useRouter } from 'next/router';
import type { ActiveFilters } from '@/components/hooks/useProductFilters';

// Filter params are prefixed so they don't clash with page params such as ?category= or ?q=
const PREFIX = 'f_';

export function useUrlFilterSync(fields: { key: string }[], sorts: string[]) {
  const router = useRouter();
  const { query } = router;

  const active = useMemo(() => {
    const result: ActiveFilters = {};
    fields.forEach(({ key }) => {
      const value = query[PREFIX + key];
      if (value) result[key] = Array.isArray(value) ? value : [value];
    });
    return result;
  }, [fields, query]);

  const sort = typeof query.sort === 'string' && sorts.includes(query.sort) ? query.sort : sorts[0];

  const update = (next: ActiveFilters, nextSort: string = sort) => {
    const params = Object.fromEntries(
      Object.entries(query).filter(([key]) => !key.startsWith(PREFIX) && key !== 'sort'),
    );
    Object.entries(next).forEach(([key, values]) => {
      if (values.length) params[PREFIX + key] = values;
    });
    if (nextSort !== sorts[0]) params.sort = nextSort;
    router.replace({ pathname: router.pathname, query: params }, undefined, { shallow: true, scroll: false });
  };

  return { active, sort, update };
}
