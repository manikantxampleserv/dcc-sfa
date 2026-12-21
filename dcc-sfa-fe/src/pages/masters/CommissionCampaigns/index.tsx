import { Add, Campaign, CheckCircle, Pending } from '@mui/icons-material';
import { Box, Checkbox, Chip, FormControlLabel, MenuItem } from '@mui/material';
import {
  useCommissionCampaigns,
  useDeleteCommissionCampaign,
  useSaveCommissionCampaign,
} from 'hooks/useCommission';
import React, { useMemo, useState } from 'react';
import { type CommissionCampaign } from 'services/commission';
import { DeleteButton, EditButton } from 'shared/ActionButton';
import Button from 'shared/Button';
import CustomDrawer from 'shared/Drawer';
import Input from 'shared/Input';
import SearchInput from 'shared/SearchInput';
import Select from 'shared/Select';
import StatsCard from 'shared/StatsCard';
import Table, { type TableColumn } from 'shared/Table';
import { fmtPct } from '../../commission/commissionUtils';

const getMonthString = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

const getNextMonthString = (date = new Date()) =>
  getMonthString(new Date(date.getFullYear(), date.getMonth() + 1, 1));

const CommissionCampaignsPage: React.FC = () => {
  const { data, isLoading } = useCommissionCampaigns();
  const saveMutation = useSaveCommissionCampaign();
  const deleteMutation = useDeleteCommissionCampaign();

  const campaigns = data?.campaigns || [];
  const targetGroups = data?.targetGroups || [];
  const zones = data?.zones || [];
  const routes = data?.routes || [];

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<CommissionCampaign | null>(null);

  const [name, setName] = useState('');
  const [effectiveMonth, setEffectiveMonth] = useState(() =>
    getMonthString(new Date())
  );
  const [endMonth, setEndMonth] = useState(() => getNextMonthString());
  const [status, setStatus] = useState<'Draft' | 'Approved'>('Draft');
  const [targetGroupsStr, setTargetGroupsStr] = useState('All');
  const [scopeWhere, setScopeWhere] = useState('All');
  const [minAchievement, setMinAchievement] = useState('100');
  const [multiplier, setMultiplier] = useState('1.25');
  const [scopeType, setScopeType] = useState<'line' | 'route'>('line');
  const [appliesToSupervisor, setAppliesToSupervisor] = useState(true);
  const [notes, setNotes] = useState('');

  const filteredCampaigns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campaigns.filter(c => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.target_groups.toLowerCase().includes(q) &&
        !c.scope_where.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [campaigns, search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setEffectiveMonth(getMonthString(new Date()));
    setEndMonth(getNextMonthString());
    setStatus('Draft');
    setTargetGroupsStr('All');
    setScopeWhere('All');
    setMinAchievement('100');
    setMultiplier('1.25');
    setScopeType('line');
    setAppliesToSupervisor(true);
    setNotes('');
    setDrawerOpen(true);
  };

  const openEdit = (row: CommissionCampaign) => {
    setEditing(row);
    setName(row.name);
    setEffectiveMonth(row.effective_month);
    setEndMonth(row.end_month || '');
    setStatus(row.status);
    setTargetGroupsStr(row.target_groups || 'All');
    setScopeWhere(row.scope_where || 'All');
    setMinAchievement(String(Math.round(row.min_achievement * 100)));
    setMultiplier(String(row.multiplier));
    setScopeType(row.scope_type);
    setAppliesToSupervisor(row.applies_to_supervisor);
    setNotes(row.notes || '');
    setDrawerOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(
      {
        id: editing?.id,
        payload: {
          name,
          effective_month: effectiveMonth,
          end_month: endMonth || null,
          status,
          target_groups: targetGroupsStr || 'All',
          scope_where: scopeWhere || 'All',
          min_achievement: Number(minAchievement || 100) / 100,
          multiplier: Number(multiplier || 1),
          scope_type: scopeType,
          applies_to_supervisor: appliesToSupervisor,
          notes,
        },
      },
      { onSuccess: () => setDrawerOpen(false) }
    );
  };

  const approvedCount = campaigns.filter(c => c.status === 'Approved').length;

  const columns: TableColumn<CommissionCampaign>[] = [
    {
      id: 'name',
      label: 'Campaign Name',
      render: val => <span className="font-semibold text-gray-900">{val}</span>,
    },
    {
      id: 'effective_month',
      label: 'Period',
      render: (_v, row) => (
        <span className="text-xs text-gray-700">
          {row.effective_month}
          {row.end_month ? ` → ${row.end_month}` : ' onwards'}
        </span>
      ),
    },
    {
      id: 'target_groups',
      label: 'Target Groups',
      render: val => <span className="text-xs text-gray-700">{val}</span>,
    },
    {
      id: 'scope_where',
      label: 'Zones / Routes',
      render: val => <span className="text-xs text-gray-700">{val}</span>,
    },
    {
      id: 'min_achievement',
      label: 'Min Ach.',
      render: val => <span className="text-xs font-medium">{fmtPct(val)}</span>,
    },
    {
      id: 'multiplier',
      label: 'Multiplier',
      render: val => (
        <Chip
          size="small"
          label={`${val}x`}
          color="primary"
          variant="outlined"
        />
      ),
    },
    {
      id: 'scope_type',
      label: 'Scope',
      render: (_v, row) => (
        <span className="text-xs text-gray-700 capitalize">
          {row.scope_type} {row.applies_to_supervisor ? '+ Sup' : ''}
        </span>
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
      id: 'actions',
      label: 'Actions',
      render: (_v, row) => (
        <div className="flex items-center gap-1">
          <EditButton onClick={() => openEdit(row)} tooltip="Edit campaign" />
          <DeleteButton
            onClick={() => deleteMutation.mutate(row.id)}
            tooltip={`Delete ${row.name}`}
            itemName={row.name}
            confirmDelete={true}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <Box className="!mb-3 !flex !justify-between !items-center">
        <Box>
          <p className="!font-bold text-xl !text-gray-900">
            Commission Campaigns
          </p>
          <p className="!text-gray-500 text-sm">
            Configure multiplier campaigns by target group, route/zone, and
            minimum achievement
          </p>
        </Box>
      </Box>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <StatsCard
          title="Total Campaigns"
          value={campaigns.length}
          icon={<Campaign className="w-6 h-6" />}
          color="blue"
          isLoading={isLoading}
        />
        <StatsCard
          title="Approved Campaigns"
          value={approvedCount}
          icon={<CheckCircle className="w-6 h-6" />}
          color="green"
          isLoading={isLoading}
        />
        <StatsCard
          title="Draft Campaigns"
          value={campaigns.length - approvedCount}
          icon={<Pending className="w-6 h-6" />}
          color="amber"
          isLoading={isLoading}
        />
      </div>

      <Table
        data={filteredCampaigns}
        columns={columns}
        loading={isLoading}
        pagination={false}
        actions={
          <div className="flex justify-between w-full items-center flex-wrap gap-2">
            <div className="flex items-center flex-wrap gap-2">
              <SearchInput
                placeholder="Search Campaigns"
                value={search}
                onChange={setSearch}
                debounceMs={300}
                showClear={true}
                fullWidth={false}
                className="!min-w-80"
              />
              <Select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                size="small"
                disableClearable
              >
                <MenuItem value="all">All Status</MenuItem>
                <MenuItem value="Approved">Approved</MenuItem>
                <MenuItem value="Draft">Draft</MenuItem>
              </Select>
            </div>
            <div className="flex items-center flex-wrap gap-2">
              <Button
                variant="contained"
                className="!capitalize"
                startIcon={<Add />}
                onClick={openCreate}
              >
                New Campaign
              </Button>
            </div>
          </div>
        }
        emptyMessage="No commission campaigns configured yet."
      />

      <CustomDrawer
        open={drawerOpen}
        setOpen={setDrawerOpen}
        title={editing ? `Edit Campaign: ${editing.name}` : 'New Campaign'}
        size="medium"
      >
        <form onSubmit={handleSave} className="p-5 flex flex-col gap-4">
          <Input
            label="Campaign Name"
            value={name}
            onChange={e => setName(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Effective Month"
              type="month"
              value={effectiveMonth}
              onChange={e => setEffectiveMonth(e.target.value)}
              required
            />
            <Input
              label="End Month (Optional)"
              type="month"
              value={endMonth}
              onChange={e => setEndMonth(e.target.value)}
            />
            <Select
              label="Status"
              value={status}
              onChange={e =>
                setStatus(e.target.value as 'Draft' | 'Approved')
              }
            >
              <MenuItem value="Draft">Draft</MenuItem>
              <MenuItem value="Approved">Approved</MenuItem>
            </Select>
          </div>

          <Input
            label="Target Groups (comma-separated or 'All')"
            value={targetGroupsStr}
            onChange={e => setTargetGroupsStr(e.target.value)}
            helperText={`Available: ${targetGroups.map(t => t.name).join(', ') || 'None'}`}
          />

          <Input
            label="Zones / Routes (comma-separated or 'All')"
            value={scopeWhere}
            onChange={e => setScopeWhere(e.target.value)}
            helperText={`Zones: ${zones.map(z => z.name).slice(0, 6).join(', ')} | Routes: ${routes.map(r => r.code).slice(0, 5).join(', ')}`}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Min Achievement (%)"
              type="number"
              value={minAchievement}
              onChange={e => setMinAchievement(e.target.value)}
            />
            <Input
              label="Multiplier (e.g. 1.25)"
              type="number"
              inputProps={{ step: '0.05' }}
              value={multiplier}
              onChange={e => setMultiplier(e.target.value)}
            />
            <Select
              label="Trigger Scope"
              value={scopeType}
              onChange={e => setScopeType(e.target.value as 'line' | 'route')}
            >
              <MenuItem value="line">Per Target Group Line</MenuItem>
              <MenuItem value="route">Whole Route</MenuItem>
            </Select>
          </div>

          <FormControlLabel
            control={
              <Checkbox
                checked={appliesToSupervisor}
                onChange={e => setAppliesToSupervisor(e.target.checked)}
              />
            }
            label="Applies to Supervisor Commission"
          />

          <Input
            label="Notes"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            multiline
            rows={2}
          />

          <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
            <Button variant="outlined" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              {editing ? 'Update Campaign' : 'Save Campaign'}
            </Button>
          </div>
        </form>
      </CustomDrawer>
    </>
  );
};

export default CommissionCampaignsPage;
