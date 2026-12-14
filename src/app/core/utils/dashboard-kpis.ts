export interface Kpi {
  key: string;
  label: string;
  value: number | string;
  icon: string;
}

const ICONS: [RegExp, string][] = [
  [/payment|amount|revenue|collect/i, 'payments'],
  [/client/i, 'groups'],
  [/lead/i, 'person_search'],
  [/user|member|staff/i, 'badge'],
  [/team/i, 'diversity_3'],
  [/reject/i, 'cancel'],
  [/pending/i, 'hourglass_top'],
  [/verif|complete|done/i, 'task_alt'],
  [/document|file/i, 'description'],
  [/assign/i, 'assignment_ind'],
  [/referr/i, 'share'],
];

/** "totalClients" / "pending_documents" → "Total Clients" / "Pending Documents" */
export function humanize(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, c => c.toUpperCase());
}

export function iconFor(key: string): string {
  return (ICONS.find(([re]) => re.test(key)) || [null, 'insights'])[1] as string;
}

/** Reads a count from the shapes the backend uses: 5, { count }, { total }, { data }. */
export function asCount(value: any): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '' && !isNaN(+value)) return +value;
  if (value && typeof value === 'object') return asCount(value.count ?? value.total ?? value.data ?? 0);
  return 0;
}

/**
 * Turns an undocumented dashboard response into KPI cards: every numeric field
 * (top level, or one level down) becomes a card. Ids are skipped.
 */
export function toKpis(res: any): Kpi[] {
  const out: Kpi[] = [];
  const src = res?.data && typeof res.data === 'object' && !Array.isArray(res.data) ? res.data : res;
  if (!src || typeof src !== 'object') return out;

  const push = (key: string, val: any) => {
    if (/(^|_)id$|Id$/.test(key)) return;
    const n = typeof val === 'number' ? val
      : typeof val === 'string' && val.trim() !== '' && !isNaN(+val) ? +val : null;
    if (n === null) return;
    out.push({ key, label: humanize(key), value: n, icon: iconFor(key) });
  };

  for (const [k, v] of Object.entries(src)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      for (const [k2, v2] of Object.entries(v)) push(`${k} ${k2}`, v2);
    } else {
      push(k, v);
    }
  }
  return out;
}

/** Finds a time series ([{ date|day|label, amount|value|total }]) anywhere at the top level. */
export function findSeries(res: any): { labels: string[]; values: number[] } | null {
  const src = res?.data && typeof res.data === 'object' ? res.data : res;
  if (!src || typeof src !== 'object') return null;
  for (const v of Object.values(src)) {
    if (Array.isArray(v) && v.length && typeof v[0] === 'object') {
      const first = v[0];
      const lk = ['date', 'day', 'label', 'month', 'period'].find(k => k in first);
      const vk = ['amount', 'value', 'total', 'count', 'sum'].find(k => k in first);
      if (lk && vk) {
        return {
          labels: v.map((r: any) => {
            const d = new Date(r[lk]);
            return isNaN(d.getTime()) ? String(r[lk]) : `${d.getDate()}/${d.getMonth() + 1}`;
          }),
          values: v.map((r: any) => asCount(r[vk])),
        };
      }
    }
  }
  return null;
}

/** Unwraps list responses: [..], { items }, { data }, { clients }. */
export function asList(res: any): any[] {
  if (Array.isArray(res)) return res;
  return res?.items ?? res?.data ?? res?.clients ?? res?.results ?? [];
}

/** Counts records per status and returns one card per status, busiest first. */
export function statusKpis(rows: any[], statusLabels: Record<string, string> = {}): Kpi[] {
  const counts = new Map<string, number>();
  for (const r of rows) {
    const raw = r?.status ?? 'Unknown';
    const s = statusLabels[String(raw)] ?? (String(raw).trim() || 'Unknown');
    counts.set(s, (counts.get(s) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([s, n]) => ({ key: 'status-' + s, label: humanize(s), value: n, icon: iconFor(s) === 'insights' ? 'label' : iconFor(s) }));
}
