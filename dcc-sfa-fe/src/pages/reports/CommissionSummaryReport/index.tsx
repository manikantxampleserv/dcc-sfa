import { CheckCircle, WarningAmber } from '@mui/icons-material';
import { Box, Chip } from '@mui/material';
import { useCommissionSummaryReport } from 'hooks/useCommission';
import { Award, BarChart3, Download, TrendingUp, Users } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import Button from 'shared/Button';
import { PopConfirm } from 'shared/DeleteConfirmation';
import Input from 'shared/Input';
import StatsCard from 'shared/StatsCard';
import Table, { type TableColumn } from 'shared/Table';
import {
  defaultCommissionMonth,
  exportCommissionXlsx,
  fmtInt,
  fmtPct,
  fmtTzs,
} from '../../commission/commissionUtils';

const CommissionSummaryReportPage: React.FC = () => {
  const [month, setMonth] = useState(defaultCommissionMonth);
  const { data, isLoading } = useCommissionSummaryReport(month);

  const run = data?.run;
  const tot = data?.tot;
  const checks: any[] = data?.checks || [];
  const rp: any[] = data?.rp || [];

  const byZone = useMemo(() => {
    const map = new Map<
      string,
      { zone: string; T: number; A: number; base: number; boost: number }
    >();
    rp.forEach(r => {
      const cur = map.get(r.zone) || {
        zone: r.zone,
        T: 0,
        A: 0,
        base: 0,
        boost: 0,
      };
      cur.T += r.T;
      cur.A += r.A;
      cur.base += r.pool;
      cur.boost += r.boost;
      map.set(r.zone, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.boost - a.boost);
  }, [rp]);

  const byTg = useMemo(() => {
    const map = new Map<
      string,
      { tg: string; T: number; A: number; base: number; boost: number }
    >();
    rp.forEach(r => {
      const cur = map.get(r.tg) || {
        tg: r.tg,
        T: 0,
        A: 0,
        base: 0,
        boost: 0,
      };
      cur.T += r.T;
      cur.A += r.A;
      cur.base += r.pool;
      cur.boost += r.boost;
      map.set(r.tg, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.boost - a.boost);
  }, [rp]);

  const handleExport = () => {
    exportCommissionXlsx(
      `commission_summary_${month}`,
      'Zone Summary',
      byZone.map(z => ({
        Zone: z.zone,
        Target: z.T,
        Actual: z.A,
        'Achievement %': z.T ? Number(((z.A / z.T) * 100).toFixed(1)) : '',
        'Base Pool (TZS)': Math.round(z.base),
        'Boosted Pool (TZS)': Math.round(z.boost),
      }))
    );
  };

  const zoneColumns: TableColumn<any>[] = [
    {
      id: 'zone',
      label: 'Zone',
      render: val => <span className="font-semibold text-gray-800">{val}</span>,
    },
    { id: 'T', label: 'Target', numeric: true, render: val => fmtInt(val) },
    { id: 'A', label: 'Actual', numeric: true, render: val => fmtInt(val) },
    {
      id: 'ach',
      label: 'Ach %',
      numeric: true,
      render: (_v, row) => fmtPct(row.T ? row.A / row.T : null),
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

  const tgColumns: TableColumn<any>[] = [
    {
      id: 'tg',
      label: 'Target Group',
      render: val => <span className="font-semibold text-gray-800">{val}</span>,
    },
    { id: 'T', label: 'Target', numeric: true, render: val => fmtInt(val) },
    { id: 'A', label: 'Actual', numeric: true, render: val => fmtInt(val) },
    {
      id: 'ach',
      label: 'Ach %',
      numeric: true,
      render: (_v, row) => fmtPct(row.T ? row.A / row.T : null),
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
            Commission Summary Report
          </p>
          <p className="!text-gray-500 text-sm">
            Executive summary of monthly commission pool, salesmen + supervisor
            payouts, zone/group breakdown, and audit checks
          </p>
        </Box>
        <PopConfirm
          title="Export Report to Excel"
          description="Are you sure you want to export the commission summary report to Excel?"
          onConfirm={handleExport}
          confirmText="Export"
          cancelText="Cancel"
          placement="bottom"
        >
          <Button
            startIcon={<Download className="w-4 h-4" />}
            variant="outlined"
            disabled={!tot}
          >
            Export to Excel
          </Button>
        </PopConfirm>
      </Box>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="w-56">
          <Input
            type="month"
            label="Month"
            value={month}
            onChange={e => setMonth(e.target.value)}
            size="small"
          />
        </div>
        {run && (
          <Chip
            label={`Run Status: ${run.status}`}
            color={run.status === 'Approved' ? 'success' : 'warning'}
            variant="outlined"
          />
        )}
      </div>

      {tot ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatsCard
              title="Total Payable"
              value={fmtTzs(tot.payable)}
              icon={<Award className="w-6 h-6" />}
              color="green"
              isLoading={isLoading}
            />
            <StatsCard
              title="Salesmen Payout"
              value={fmtTzs(tot.sales)}
              icon={<Users className="w-6 h-6" />}
              color="blue"
              isLoading={isLoading}
            />
            <StatsCard
              title="Supervisor Payout"
              value={fmtTzs(tot.sup)}
              icon={<BarChart3 className="w-6 h-6" />}
              color="purple"
              isLoading={isLoading}
            />
            <StatsCard
              title="Campaign Bonus"
              value={fmtTzs(tot.bonus)}
              icon={<TrendingUp className="w-6 h-6" />}
              color="amber"
              isLoading={isLoading}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Table
              data={byZone}
              columns={zoneColumns}
              loading={isLoading}
              pagination={false}
              actions={
                <p className="text-sm font-bold text-gray-800">
                  Zone Breakdown
                </p>
              }
            />
            <Table
              data={byTg}
              columns={tgColumns}
              loading={isLoading}
              pagination={false}
              actions={
                <p className="text-sm font-bold text-gray-800">
                  Target Group Breakdown
                </p>
              }
            />
          </div>

          <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-4">
            <h3 className="text-sm font-bold text-gray-800 mb-3">
              Reconciliation Checks
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {checks.map((chk, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-between p-3 rounded-lg border text-xs ${
                    chk.ok
                      ? 'bg-green-50 border-green-200 text-green-900'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  <div className="flex items-center gap-2 font-medium">
                    {chk.ok ? (
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    ) : (
                      <WarningAmber className="w-4 h-4 text-red-600" />
                    )}
                    <span>{chk.l}</span>
                  </div>
                  <span className="font-semibold">
                    {fmtInt(chk.a)} vs {fmtInt(chk.b)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-8 text-center text-gray-500 text-sm">
          {isLoading
            ? 'Loading summary...'
            : `No calculated run found for ${month}. Calculate a Commission Run first.`}
        </div>
      )}
    </div>
  );
};

export default CommissionSummaryReportPage;
