import { Description } from '@mui/icons-material';
import CloseIcon from '@mui/icons-material/Close';
import {
  Avatar,
  Box,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
} from '@mui/material';
import { useSupervisorCommissionReport } from 'hooks/useCommission';
import { Award, CheckCircle, Download, Users } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { ActionButton } from 'shared/ActionButton';
import Button from 'shared/Button';
import { PopConfirm } from 'shared/DeleteConfirmation';
import Input from 'shared/Input';
import SearchInput from 'shared/SearchInput';
import StatsCard from 'shared/StatsCard';
import Table, { type TableColumn } from 'shared/Table';
import {
  defaultCommissionMonth,
  exportCommissionXlsx,
  fmtInt,
  fmtPct,
  fmtTzs,
} from '../../commission/commissionUtils';

const CommissionSupervisorReportPage: React.FC = () => {
  const [month, setMonth] = useState(defaultCommissionMonth);
  const [search, setSearch] = useState('');
  const [stmtSup, setStmtSup] = useState<any | null>(null);

  const { data, isLoading } = useSupervisorCommissionReport({
    month,
    search: search || undefined,
  });

  const rows: any[] = data?.rows || [];
  const rp: any[] = data?.rp || [];
  const tot = data?.tot;

  const stmtLines = useMemo(() => {
    if (!stmtSup) return [];
    const zones = new Set(stmtSup.zones || []);
    return rp.filter(l => zones.has(l.zone));
  }, [stmtSup, rp]);

  const handleExport = () => {
    exportCommissionXlsx(
      `supervisor_commission_${month}`,
      'Supervisor Commission',
      rows.map(r => ({
        Code: r.code,
        Name: r.name,
        Zones: (r.zones || []).join(', '),
        Routes: r.routes,
        Target: r.T,
        Actual: r.A,
        'Achievement %': r.ach != null ? Number((r.ach * 100).toFixed(1)) : '',
        'Qualified Lines': `${r.qual}/${r.nlines}`,
        'Base Pool (TZS)': Math.round(r.base),
        'Sup Base (TZS)': Math.round(r.supBase),
        Weight: r.w,
        'Net Payout (TZS)': r.pay,
      }))
    );
  };

  const columns: TableColumn<any>[] = [
    {
      id: 'name',
      label: 'Supervisor',
      render: (val, row) => {
        const initials =
          String(val || 'S')
            .split(' ')
            .map((n: string) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2) || 'S';
        return (
          <div className="flex items-center gap-2">
            <Avatar variant="rounded" className="!bg-blue-200 !text-blue-600">
              {initials}
            </Avatar>
            <div className="flex flex-col">
              <span className="font-semibold text-gray-700">{val}</span>
              <span className="text-xs text-gray-400 mt-0.5">{row.code}</span>
            </div>
          </div>
        );
      },
    },
    {
      id: 'zones',
      label: 'Zones',
      render: val => (
        <span className="text-xs text-gray-700">{(val || []).join(', ')}</span>
      ),
    },
    { id: 'routes', label: 'Routes', numeric: true },
    { id: 'T', label: 'Target', numeric: true, render: val => fmtInt(val) },
    { id: 'A', label: 'Actual', numeric: true, render: val => fmtInt(val) },
    { id: 'ach', label: 'Ach %', numeric: true, render: val => fmtPct(val) },
    {
      id: 'qual',
      label: 'Qualified',
      render: (_v, row) => `${row.qual} / ${row.nlines}`,
    },
    {
      id: 'supBase',
      label: 'Sup Base',
      numeric: true,
      render: val => fmtTzs(val),
    },
    { id: 'w', label: 'Weight', numeric: true, render: val => `${val}x` },
    {
      id: 'pay',
      label: 'Net Payout',
      numeric: true,
      render: val => (
        <span className="font-bold text-green-700">{fmtTzs(val)}</span>
      ),
    },
    {
      id: 'actions',
      label: 'Statement',
      render: (_v, row) => (
        <ActionButton
          onClick={() => setStmtSup(row)}
          tooltip="View Supervisor Statement"
          icon={<Description className="w-4 h-4" />}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Box className="!flex !justify-between !items-center">
        <Box>
          <p className="!font-bold text-xl !text-gray-900">
            Supervisor Commission Report
          </p>
          <p className="!text-gray-500 text-sm">
            Zone-wise supervisor performance, qualified lines, override pool,
            and printable statements
          </p>
        </Box>
        <PopConfirm
          title="Export Report to Excel"
          description="Are you sure you want to export the current supervisor commission report to Excel?"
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            type="month"
            label="Month"
            value={month}
            onChange={e => setMonth(e.target.value)}
            size="small"
          />
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search supervisor or zone..."
          />
        </div>
      </div>

      {tot && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatsCard
            title="Supervisors"
            value={rows.length}
            icon={<Users className="w-6 h-6" />}
            color="blue"
            isLoading={isLoading}
          />
          <StatsCard
            title="Qualified Route Lines"
            value={`${tot.qual} / ${tot.nlines}`}
            icon={<CheckCircle className="w-6 h-6" />}
            color="purple"
            isLoading={isLoading}
          />
          <StatsCard
            title="Total Supervisor Payout"
            value={fmtTzs(tot.sup)}
            icon={<Award className="w-6 h-6" />}
            color="green"
            isLoading={isLoading}
          />
        </div>
      )}

      <Table
        data={rows}
        columns={columns}
        loading={isLoading}
        pagination={false}
        emptyMessage={`No calculated run found for ${month}. Calculate a Commission Run first.`}
      />

      <Dialog
        open={Boolean(stmtSup)}
        onClose={() => setStmtSup(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle className="flex items-center justify-between">
          <span>
            Supervisor Statement — {stmtSup?.name} ({month})
          </span>
          <div className="flex items-center gap-2">
            {stmtSup && (
              <Button
                size="small"
                variant="outlined"
                startIcon={<Download className="w-3.5 h-3.5" />}
                onClick={() =>
                  exportCommissionXlsx(
                    `supervisor_statement_${stmtSup.code}_${month}`,
                    'Statement',
                    stmtLines.map(l => ({
                      Zone: l.zone,
                      Route: l.route,
                      'Target Group': l.tg,
                      Target: l.T,
                      Actual: l.A,
                      'Sup Base (TZS)': Math.round(l.supBase),
                    }))
                  )
                }
              >
                Export
              </Button>
            )}
            <IconButton onClick={() => setStmtSup(null)} size="small">
              <CloseIcon />
            </IconButton>
          </div>
        </DialogTitle>
        <DialogContent dividers>
          {stmtSup && (
            <div className="flex flex-col gap-4 text-xs">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-gray-50 p-3 rounded-lg border">
                <div>
                  <div className="text-gray-500">Supervisor</div>
                  <div className="font-semibold">
                    {stmtSup.name} ({stmtSup.code})
                  </div>
                </div>
                <div>
                  <div className="text-gray-500">Zones</div>
                  <div className="font-semibold">
                    {(stmtSup.zones || []).join(', ')}
                  </div>
                </div>
                <div>
                  <div className="text-gray-500">Weight</div>
                  <div className="font-semibold">{stmtSup.w}x</div>
                </div>
                <div>
                  <div className="text-gray-500">Net Payout</div>
                  <div className="font-bold text-green-700 text-sm">
                    {fmtTzs(stmtSup.pay)}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto border rounded-lg">
                <table className="min-w-full text-xs">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-3 py-2 text-left">Zone</th>
                      <th className="px-3 py-2 text-left">Route</th>
                      <th className="px-3 py-2 text-left">Target Group</th>
                      <th className="px-3 py-2 text-right">Target</th>
                      <th className="px-3 py-2 text-right">Actual</th>
                      <th className="px-3 py-2 text-right">Sup Base</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {stmtLines.map((l, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2">{l.zone}</td>
                        <td className="px-3 py-2 font-semibold">{l.route}</td>
                        <td className="px-3 py-2">{l.tg}</td>
                        <td className="px-3 py-2 text-right">{fmtInt(l.T)}</td>
                        <td className="px-3 py-2 text-right">{fmtInt(l.A)}</td>
                        <td className="px-3 py-2 text-right font-semibold">
                          {fmtTzs(l.supBase)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CommissionSupervisorReportPage;
