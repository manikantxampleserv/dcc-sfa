import { Box, Chip, MenuItem } from '@mui/material';
import { useRoutePerformanceReport } from 'hooks/useCommission';
import { Award, CheckCircle, Download, TrendingUp } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import Button from 'shared/Button';
import { PopConfirm } from 'shared/DeleteConfirmation';
import Input from 'shared/Input';
import SearchInput from 'shared/SearchInput';
import Select from 'shared/Select';
import StatsCard from 'shared/StatsCard';
import Table, { type TableColumn } from 'shared/Table';
import {
  defaultCommissionMonth,
  exportCommissionXlsx,
  fmtInt,
  fmtPct,
  fmtTzs,
} from '../../commission/commissionUtils';

const CommissionRoutePerformancePage: React.FC = () => {
  const [month, setMonth] = useState(defaultCommissionMonth);
  const [zone, setZone] = useState('');
  const [tg, setTg] = useState('');
  const [qual, setQual] = useState('');
  const [search, setSearch] = useState('');

  const { data, isLoading } = useRoutePerformanceReport({
    month,
    zone: zone || undefined,
    tg: tg || undefined,
    q: qual || undefined,
    search: search || undefined,
  });

  const rows: any[] = data?.rows || [];
  const tot = data?.tot;

  const zones = useMemo(
    () => Array.from(new Set(rows.map(r => r.zone))).sort(),
    [rows]
  );
  const tgs = useMemo(
    () => Array.from(new Set(rows.map(r => r.tg))).sort(),
    [rows]
  );

  const handleExport = () => {
    exportCommissionXlsx(
      `route_performance_${month}`,
      'Route Performance',
      rows.map(r => ({
        Zone: r.zone,
        Route: r.route,
        'Target Group': r.tg,
        Target: r.T,
        Posted: r.posted,
        Excluded: r.excl,
        Counted: r.A,
        'Achievement %': r.ach != null ? Number((r.ach * 100).toFixed(1)) : '',
        Qualified: r.q,
        Multiplier: Number(r.m.toFixed(3)),
        'Rate (TZS)': r.rate,
        'Base Pool (TZS)': Math.round(r.pool),
        'Campaign Mult': Number(r.cm.toFixed(2)),
        'Boosted Pool (TZS)': Math.round(r.boost),
        Campaigns: (r.camps || []).join(', '),
      }))
    );
  };

  const columns: TableColumn<any>[] = [
    { id: 'zone', label: 'Zone' },
    {
      id: 'route',
      label: 'Route',
      render: val => <span className="font-semibold text-gray-900">{val}</span>,
    },
    { id: 'tg', label: 'Target Group' },
    { id: 'T', label: 'Target', numeric: true, render: val => fmtInt(val) },
    {
      id: 'posted',
      label: 'Posted',
      numeric: true,
      render: val => fmtInt(val),
    },
    {
      id: 'A',
      label: 'Counted',
      numeric: true,
      render: val => fmtInt(val),
    },
    {
      id: 'ach',
      label: 'Ach %',
      numeric: true,
      render: val => {
        if (val == null) return <span className="text-gray-400">—</span>;
        const pct = Number(val) * 100;
        const color =
          pct >= 100
            ? 'success'
            : pct >= 75
              ? 'info'
              : pct >= 50
                ? 'warning'
                : 'error';
        return (
          <Chip
            size="small"
            label={`${pct.toFixed(1)}%`}
            variant="outlined"
            color={color}
          />
        );
      },
    },
    {
      id: 'q',
      label: 'Qualified',
      render: val => (
        <Chip
          size="small"
          label={val}
          color={
            val === 'Yes' ? 'success' : val === 'No' ? 'error' : 'default'
          }
          variant="outlined"
        />
      ),
    },
    {
      id: 'rate',
      label: 'Rate',
      numeric: true,
      render: val => fmtTzs(val),
    },
    {
      id: 'pool',
      label: 'Base Pool',
      numeric: true,
      render: val => fmtTzs(val),
    },
    {
      id: 'cm',
      label: 'Camp. Mult',
      numeric: true,
      render: val => `${Number(val || 1).toFixed(2)}x`,
    },
    {
      id: 'boost',
      label: 'Boosted Pool',
      numeric: true,
      render: val => (
        <span className="font-semibold text-blue-700">{fmtTzs(val)}</span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Box className="!flex !justify-between !items-center">
        <Box>
          <p className="!font-bold text-xl !text-gray-900">
            Route Performance Report
          </p>
          <p className="!text-gray-500 text-sm">
            Route × Target Group achievement, qualification, rate, base pool,
            and campaign boost
          </p>
        </Box>
        <PopConfirm
          title="Export Report to Excel"
          description="Are you sure you want to export the current report data to Excel?"
          onConfirm={handleExport}
          confirmText="Export"
          cancelText="Cancel"
          placement="bottom"
        >
          <Button
            startIcon={<Download className="w-4 h-4" />}
            variant="outlined"
            disabled={rows.length === 0}
          >
            Export to Excel
          </Button>
        </PopConfirm>
      </Box>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Input
            type="month"
            label="Month"
            value={month}
            onChange={e => setMonth(e.target.value)}
            size="small"
          />
          <Select
            label="Zone"
            value={zone}
            onChange={e => setZone(e.target.value as string)}
            size="small"
            disableClearable
          >
            <MenuItem value="">All Zones</MenuItem>
            {zones.map(z => (
              <MenuItem key={z} value={z}>
                {z}
              </MenuItem>
            ))}
          </Select>
          <Select
            label="Target Group"
            value={tg}
            onChange={e => setTg(e.target.value as string)}
            size="small"
            disableClearable
          >
            <MenuItem value="">All Groups</MenuItem>
            {tgs.map(t => (
              <MenuItem key={t} value={t}>
                {t}
              </MenuItem>
            ))}
          </Select>
          <Select
            label="Qualified"
            value={qual}
            onChange={e => setQual(e.target.value as string)}
            size="small"
            disableClearable
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="Yes">Yes</MenuItem>
            <MenuItem value="No">No</MenuItem>
            <MenuItem value="No target">No target</MenuItem>
          </Select>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search route, zone, group..."
          />
        </div>
      </div>

      {tot && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatsCard
            title="Route Lines"
            value={rows.length}
            icon={<TrendingUp className="w-6 h-6" />}
            color="blue"
            isLoading={isLoading}
          />
          <StatsCard
            title="Qualified Lines"
            value={`${tot.qual} / ${tot.nlines}`}
            icon={<CheckCircle className="w-6 h-6" />}
            color="green"
            isLoading={isLoading}
          />
          <StatsCard
            title="Base Pool"
            value={fmtTzs(tot.basePool)}
            icon={<Award className="w-6 h-6" />}
            color="purple"
            isLoading={isLoading}
          />
          <StatsCard
            title="Boosted Pool"
            value={fmtTzs(tot.boostPool)}
            icon={<TrendingUp className="w-6 h-6" />}
            color="amber"
            isLoading={isLoading}
          />
        </div>
      )}

      <Table
        data={rows}
        columns={columns}
        loading={isLoading}
        pagination={true}
        emptyMessage={`No calculated run found for ${month}. Calculate a Commission Run first.`}
      />
    </div>
  );
};

export default CommissionRoutePerformancePage;
