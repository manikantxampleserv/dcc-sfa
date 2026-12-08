import {
  Calculate,
  CheckCircle,
  Lock,
  ReceiptLong,
  WarningAmber,
} from '@mui/icons-material';
import CloseIcon from '@mui/icons-material/Close';
import {
  Box,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
} from '@mui/material';
import {
  useApproveCommissionRun,
  useCalculateCommissionRun,
  useCommissionRunDetail,
  useCommissionRuns,
} from 'hooks/useCommission';
import React, { useState } from 'react';
import Button from 'shared/Button';
import { PopConfirm } from 'shared/DeleteConfirmation';
import Input from 'shared/Input';
import StatsCard from 'shared/StatsCard';
import Table, { type TableColumn } from 'shared/Table';
import {
  defaultCommissionMonth,
  fmtInt,
  fmtTzs,
} from '../../commission/commissionUtils';

const CommissionRunPage: React.FC = () => {
  const [month, setMonth] = useState(defaultCommissionMonth);
  const [invModalOpen, setInvModalOpen] = useState(false);

  const { data: runs, isLoading: runsLoading } = useCommissionRuns();
  const { data: runDetail, isLoading: detailLoading } = useCommissionRunDetail(
    month,
    invModalOpen
  );
  const calcMutation = useCalculateCommissionRun();
  const approveMutation = useApproveCommissionRun();

  const run = runDetail?.run;
  const result = runDetail?.result;
  const tot = result?.tot;
  const checks = result?.checks || [];
  const invoiceLines = result?.invoiceLines || [];

  const isApproved = run?.status === 'Approved';

  const runColumns: TableColumn<any>[] = [
    {
      id: 'month',
      label: 'Month',
      render: val => (
        <button
          type="button"
          className="font-semibold text-blue-600 hover:underline cursor-pointer"
          onClick={() => setMonth(val)}
        >
          {val}
        </button>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      render: val => (
        <Chip
          size="small"
          label={val}
          color={val === 'Approved' ? 'success' : 'warning'}
          variant="outlined"
        />
      ),
    },
    {
      id: 'tot',
      label: 'Posted Cases',
      render: val => fmtInt(val?.posted),
    },
    {
      id: 'tot',
      label: 'Counted Cases',
      render: val => fmtInt(val?.counted),
    },
    {
      id: 'tot',
      label: 'Total Payable',
      render: val => (
        <span className="font-semibold text-gray-900">
          {fmtTzs(val?.payable)}
        </span>
      ),
    },
    {
      id: 'calculated_at',
      label: 'Calculated At',
      render: val => (val ? new Date(val).toLocaleString('en-GB') : '—'),
    },
  ];

  const invColumns: TableColumn<any>[] = [
    { id: 'date', label: 'Date' },
    { id: 'invoiceNumber', label: 'Invoice #' },
    { id: 'zone', label: 'Zone' },
    { id: 'route', label: 'Route' },
    { id: 'tg', label: 'Target Group' },
    { id: 'empName', label: 'Salesperson' },
    { id: 'customer', label: 'Customer' },
    { id: 'sku', label: 'Product' },
    {
      id: 'qty',
      label: 'Qty',
      render: val => fmtInt(val),
    },
    {
      id: 'kind',
      label: 'Type',
      render: val => (
        <Chip
          size="small"
          label={val}
          color={
            val === 'Return'
              ? 'error'
              : val === 'Default Outlet'
                ? 'warning'
                : 'success'
          }
          variant="outlined"
        />
      ),
    },
  ];

  return (
    <>
      <Box className="!mb-3 !flex !justify-between !items-center flex-wrap gap-2">
        <Box>
          <p className="!font-bold text-xl !text-gray-900">Commission Run</p>
          <p className="!text-gray-500 text-sm">
            Calculate monthly route sales commission from live SFA invoices,
            credit notes, targets, settings, and campaigns
          </p>
        </Box>
      </Box>

      {tot && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <StatsCard
            title="Posted Cases"
            value={fmtInt(tot.posted)}
            icon={<ReceiptLong className="w-6 h-6" />}
            color="blue"
            isLoading={detailLoading}
          />
          <StatsCard
            title="Counted Cases"
            value={fmtInt(tot.counted)}
            icon={<CheckCircle className="w-6 h-6" />}
            color="green"
            isLoading={detailLoading}
          />
          <StatsCard
            title="Boosted Pool"
            value={fmtTzs(tot.boostPool)}
            icon={<Calculate className="w-6 h-6" />}
            color="purple"
            isLoading={detailLoading}
          />
          <StatsCard
            title="Total Payable (Sales + Sup)"
            value={fmtTzs(tot.payable)}
            icon={<CheckCircle className="w-6 h-6" />}
            color="amber"
            isLoading={detailLoading}
          />
        </div>
      )}

      <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-4 mb-4 flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="w-48">
            <Input
              type="month"
              label="Commission Month"
              value={month}
              onChange={e => setMonth(e.target.value)}
              size="small"
            />
          </div>
          {run && (
            <Chip
              label={run.status}
              color={isApproved ? 'success' : 'warning'}
              variant="outlined"
              icon={isApproved ? <Lock /> : undefined}
            />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="contained"
            className="!capitalize"
            startIcon={<Calculate />}
            disabled={isApproved}
            loading={calcMutation.isPending}
            onClick={() => calcMutation.mutate(month)}
          >
            {run ? 'Re-calculate Run' : 'Calculate Run'}
          </Button>
          {run && !isApproved && (
            <PopConfirm
              title="Approve & Lock Commission Run"
              description={`Are you sure you want to approve and lock ${month}? Once approved, it cannot be recalculated.`}
              onConfirm={() => approveMutation.mutate(month)}
              confirmText="Approve"
              cancelText="Cancel"
              placement="top"
            >
              <Button
                variant="contained"
                color="success"
                className="!capitalize"
                startIcon={<CheckCircle />}
                loading={approveMutation.isPending}
              >
                Approve & Lock
              </Button>
            </PopConfirm>
          )}
          {run && (
            <Button
              variant="outlined"
              className="!capitalize"
              startIcon={<ReceiptLong />}
              onClick={() => setInvModalOpen(true)}
            >
              Invoice Lines
            </Button>
          )}
        </div>
      </div>

      {tot ? (
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-4 mb-4">
          <h3 className="text-sm font-bold text-gray-800 mb-3">
            Reconciliation & Audit Checks ({month})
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
      ) : (
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-8 mb-4 text-center text-gray-500 text-sm">
          No commission run calculated for <strong>{month}</strong> yet. Click{' '}
          <strong>Calculate Run</strong> above to compute payouts from live
          invoices and targets.
        </div>
      )}

      <Table
        data={runs || []}
        columns={runColumns}
        loading={runsLoading}
        pagination={false}
        actions={
          <div className="flex justify-between w-full items-center">
            <p className="text-sm font-bold text-gray-800">
              All Commission Runs
            </p>
          </div>
        }
        emptyMessage="No commission runs recorded yet."
      />

      <Dialog
        open={invModalOpen}
        onClose={() => setInvModalOpen(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle className="flex items-center justify-between">
          <span>Invoice Lines Drill-down ({month})</span>
          <IconButton onClick={() => setInvModalOpen(false)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Table
            data={invoiceLines}
            columns={invColumns}
            loading={detailLoading}
            pagination={true}
            emptyMessage="No invoice lines found for this month."
          />
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CommissionRunPage;
