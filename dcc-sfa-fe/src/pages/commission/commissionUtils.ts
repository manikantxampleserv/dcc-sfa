import * as XLSX from 'xlsx';

export const defaultCommissionMonth = (): string =>
  new Date().toISOString().slice(0, 7);

export const fmtNum = (n: number | null | undefined): string =>
  Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });

export const fmtInt = (n: number | null | undefined): string =>
  Math.round(Number(n || 0)).toLocaleString('en-US');

export const fmtTzs = (n: number | null | undefined): string =>
  `TZS ${Math.round(Number(n || 0)).toLocaleString('en-US')}`;

export const fmtPct = (ratio: number | null | undefined): string =>
  ratio === null || ratio === undefined
    ? '—'
    : `${(Number(ratio) * 100).toFixed(1)}%`;

export const exportCommissionXlsx = (
  fileName: string,
  sheetName: string,
  rows: Record<string, any>[]
) => {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${fileName}.xlsx`);
};
