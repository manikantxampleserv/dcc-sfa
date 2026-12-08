import { Description } from '@mui/icons-material';
import CloseIcon from '@mui/icons-material/Close';
import {
  Avatar,
  Box,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
} from '@mui/material';
import { useSalesmanPayoutReport } from 'hooks/useCommission';
import { Award, Download, TrendingUp, Users } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { ActionButton } from 'shared/ActionButton';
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

const CommissionSalesmanPayoutPage: React.FC = () => {
  const [month, setMonth] = useState(defaultCommissionMonth);
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [stmtEmp, setStmtEmp] = useState<any | null>(null);

  const { data, isLoading } = useSalesmanPayoutReport({
    month,
    role: role || undefined,
    search: search || undefined,
  });

  const rows: any[] = data?.rows || [];
  const ap: any[] = data?.ap || [];
  const tot = data?.tot;

  const roles = useMemo(
    () => Array.from(new Set(rows.map(r => r.role))).sort(),
    [rows]
  );

  const stmtLines = useMemo(() => {
    if (!stmtEmp) return [];
    return ap.filter(a => a.empId === stmtEmp.empId);
  }, [stmtEmp, ap]);

  const handleExport = () => {
    exportCommissionXlsx(
      `salesman_payout_${month}`,
      'Salesman Payout',
      rows.map(r => ({
        Code: r.code,
        Name: r.name,
        Role: r.role,
        Weight: r.w,
        Routes: (r.routes || []).join(', '),
        'Normal Cases': r.N,
        'Default Outlet Cases': r.D,
        'Default %': Number((r.defPct * 100).toFixed(1)),
        'Returns / Excl': r.excl,
        'Counted Cases': r.counted,
        'Boosted Share (TZS)': Math.round(r.bshare),
        'Campaign Bonus (TZS)': Math.round(r.bonus),
        'Net Payout (TZS)': r.pay,
      }))
    );
  };

  const columns: TableColumn<any>[] = [
    {
      id: 'name',
      label: 'Salesperson',
      render: (val, row) => {
        const initials =
          String(val || 'U')
            .split(' ')
            .map((n: string) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2) || 'U';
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
      id: 'role',
      label: 'Role',
      render: val => <Chip size="small" label={val} variant="outlined" />,
    },
    { id: 'w', label: 'Weight', numeric: true, render: val => `${val}x` },
    { id: 'N', label: 'Normal', numeric: true, render: val => fmtInt(val) },
    {
      id: 'D',
      label: 'Default Outlet',
      numeric: true,
      render: val => fmtInt(val),
    },
    {
      id: 'defPct',
      label: 'Def %',
      numeric: true,
      render: val => fmtPct(val),
    },
    {
      id: 'excl',
      label: 'Excluded',
      numeric: true,
      render: val => fmtInt(val),
    },
    {
      id: 'counted',
      label: 'Counted',
      numeric: true,
      render: val => fmtInt(val),
    },
    {
      id: 'bonus',
      label: 'Camp. Bonus',
      numeric: true,
      render: val => fmtTzs(val),
    },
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
          onClick={() => setStmtEmp(row)}
          tooltip="View Salesman Statement"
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
            Salesman Payout Report
          </p>
          <p className="!text-gray-500 text-sm">
            Individual salesman cases, default-outlet share, campaign bonus, and
            printable payout statements
          </p>
        </Box>
        <PopConfirm
          title="Export Report to Excel"
          description="Are you sure you want to export the current salesman payout report to Excel?"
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            type="month"
            label="Month"
            value={month}
            onChange={e => setMonth(e.target.value)}
            size="small"
          />
          <Select
            label="Role"
            value={role}
            onChange={e => setRole(e.target.value as string)}
            size="small"
            disableClearable
          >
            <MenuItem value="">All Roles</MenuItem>
            {roles.map(r => (
              <MenuItem key={r} value={r}>
                {r}
              </MenuItem>
            ))}
          </Select>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search name or code..."
          />
        </div>
      </div>

      {tot && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatsCard
            title="Salespeople Paid"
            value={rows.length}
            icon={<Users className="w-6 h-6" />}
            color="blue"
            isLoading={isLoading}
          />
          <StatsCard
            title="Counted Cases"
            value={fmtInt(tot.counted)}
            icon={<TrendingUp className="w-6 h-6" />}
            color="purple"
            isLoading={isLoading}
          />
          <StatsCard
            title="Campaign Bonus"
            value={fmtTzs(tot.bonus)}
            icon={<Award className="w-6 h-6" />}
            color="amber"
            isLoading={isLoading}
          />
          <StatsCard
            title="Total Salesmen Payout"
            value={fmtTzs(tot.sales)}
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
        pagination={true}
        emptyMessage={`No calculated run found for ${month}. Calculate a Commission Run first.`}
      />

      <Dialog
        open={Boolean(stmtEmp)}
        onClose={() => setStmtEmp(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle className="flex items-center justify-between">
          <span>
            Commission Statement — {stmtEmp?.name} ({month})
          </span>
          <div className="flex items-center gap-2">
            {stmtEmp && (
              <Button
                size="small"
                variant="outlined"
                startIcon={<Download className="w-3.5 h-3.5" />}
                onClick={() =>
                  exportCommissionXlsx(
                    `statement_${stmtEmp.code}_${month}`,
                    'Statement',
                    stmtLines.map(l => ({
                      Route: l.routeId,
                      Normal: l.N,
                      Default: l.D,
                      Counted: l.counted,
                      'Share %': Number((l.share * 100).toFixed(1)),
                      'Net (TZS)': Math.round(l.net),
                    }))
                  )
                }
              >
                Export
              </Button>
            )}
            <IconButton onClick={() => setStmtEmp(null)} size="small">
              <CloseIcon />
            </IconButton>
          </div>
        </DialogTitle>
        <DialogContent dividers>
          {stmtEmp && (
            <div className="flex flex-col gap-4 text-xs">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-gray-50 p-3 rounded-lg border">
                <div>
                  <div className="text-gray-500">Employee</div>
                  <div className="font-semibold">
                    {stmtEmp.name} ({stmtEmp.code})
                  </div>
                </div>
                <div>
                  <div className="text-gray-500">Role & Weight</div>
                  <div className="font-semibold">
                    {stmtEmp.role} ({stmtEmp.w}x)
                  </div>
                </div>
                <div>
                  <div className="text-gray-500">Routes Covered</div>
                  <div className="font-semibold">
                    {(stmtEmp.routes || []).join(', ') || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-gray-500">Net Payout</div>
                  <div className="font-bold text-green-700 text-sm">
                    {fmtTzs(stmtEmp.pay)}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto border rounded-lg">
                <table className="min-w-full text-xs">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-3 py-2 text-left">Route ID</th>
                      <th className="px-3 py-2 text-right">Normal</th>
                      <th className="px-3 py-2 text-right">Default</th>
                      <th className="px-3 py-2 text-right">Counted</th>
                      <th className="px-3 py-2 text-right">Share %</th>
                      <th className="px-3 py-2 text-right">Net (TZS)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {stmtLines.map((l, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2">{l.routeId}</td>
                        <td className="px-3 py-2 text-right">{fmtInt(l.N)}</td>
                        <td className="px-3 py-2 text-right">{fmtInt(l.D)}</td>
                        <td className="px-3 py-2 text-right">
                          {fmtInt(l.counted)}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {fmtPct(l.share)}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold">
                          {fmtTzs(l.net)}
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

export default CommissionSalesmanPayoutPage;
