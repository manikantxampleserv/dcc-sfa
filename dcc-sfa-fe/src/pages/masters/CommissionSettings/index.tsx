import { Add, CheckCircle, Layers, Settings, Tune } from '@mui/icons-material';
import { Box, Chip, MenuItem } from '@mui/material';
import {
  useCommissionSettings,
  useDeleteCommissionSetting,
  useSaveCommissionSetting,
} from 'hooks/useCommission';
import React, { useMemo, useState } from 'react';
import { type CommissionSetting } from 'services/commission';
import { DeleteButton, EditButton } from 'shared/ActionButton';
import Button from 'shared/Button';
import CustomDrawer from 'shared/Drawer';
import Input from 'shared/Input';
import SearchInput from 'shared/SearchInput';
import Select from 'shared/Select';
import StatsCard from 'shared/StatsCard';
import Table, { type TableColumn } from 'shared/Table';
import { fmtPct, fmtTzs } from '../../commission/commissionUtils';

const DEFAULT_ROLES = [
  'Salesman',
  'Container Salesman',
  'Salesman Cum Driver',
  'Supervisor',
];

const CommissionSettingsPage: React.FC = () => {
  const { data, isLoading } = useCommissionSettings();
  const saveMutation = useSaveCommissionSetting();
  const deleteMutation = useDeleteCommissionSetting();

  const settings = data?.settings || [];
  const targetGroups = data?.targetGroups || [];
  const roles = data?.roles || [];

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<CommissionSetting | null>(null);

  const [effectiveMonth, setEffectiveMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );
  const [status, setStatus] = useState<'Draft' | 'Approved'>('Draft');
  const [floorPct, setFloorPct] = useState('50');
  const [capPct, setCapPct] = useState('120');
  const [maxPayoutPct, setMaxPayoutPct] = useState('120');
  const [defOutletCapMode, setDefOutletCapMode] = useState<
    'Off' | 'On' | 'Show only'
  >('Show only');
  const [defOutletCapPct, setDefOutletCapPct] = useState('30');
  const [reconExclMode, setReconExclMode] = useState<
    'Off' | 'On' | 'Show only'
  >('On');
  const [overlapMode, setOverlapMode] = useState<'Multiply' | 'Add' | 'Max'>(
    'Multiply'
  );
  const [rates, setRates] = useState<Record<string, string>>({});
  const [roleWeights, setRoleWeights] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');

  const allRoleNames = Array.from(
    new Set([...DEFAULT_ROLES, ...roles.map(r => r.name)])
  );

  const filteredSettings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return settings.filter(s => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (
        q &&
        !s.effective_month.toLowerCase().includes(q) &&
        !(s.notes || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [settings, search, statusFilter]);

  const openCreate = () => {
    const latest = settings[0];
    setEditing(null);
    setEffectiveMonth(new Date().toISOString().slice(0, 7));
    setStatus('Draft');
    setFloorPct(String(Math.round((latest?.floor_pct ?? 0.5) * 100)));
    setCapPct(String(Math.round((latest?.cap_pct ?? 1.2) * 100)));
    setMaxPayoutPct(String(Math.round((latest?.max_payout_pct ?? 1.2) * 100)));
    setDefOutletCapMode(latest?.def_outlet_cap_mode || 'Show only');
    setDefOutletCapPct(
      String(Math.round((latest?.def_outlet_cap_pct ?? 0.3) * 100))
    );
    setReconExclMode(latest?.recon_excl_mode || 'On');
    setOverlapMode(latest?.campaign_overlap_mode || 'Multiply');

    const initRates: Record<string, string> = {};
    targetGroups.forEach(tg => {
      initRates[String(tg.id)] = String(
        latest?.rates?.[String(tg.id)] ?? latest?.rates?.[tg.name] ?? 100
      );
    });
    setRates(initRates);

    const initWeights: Record<string, string> = {};
    allRoleNames.forEach(rn => {
      initWeights[rn] = String(
        latest?.role_weights?.[rn] ?? (rn === 'Supervisor' ? 0.25 : 1)
      );
    });
    setRoleWeights(initWeights);
    setNotes('');
    setDrawerOpen(true);
  };

  const openEdit = (row: CommissionSetting) => {
    setEditing(row);
    setEffectiveMonth(row.effective_month);
    setStatus(row.status);
    setFloorPct(String(Math.round(row.floor_pct * 100)));
    setCapPct(String(Math.round(row.cap_pct * 100)));
    setMaxPayoutPct(String(Math.round(row.max_payout_pct * 100)));
    setDefOutletCapMode(row.def_outlet_cap_mode);
    setDefOutletCapPct(String(Math.round(row.def_outlet_cap_pct * 100)));
    setReconExclMode(row.recon_excl_mode);
    setOverlapMode(row.campaign_overlap_mode);

    const initRates: Record<string, string> = {};
    targetGroups.forEach(tg => {
      initRates[String(tg.id)] = String(
        row.rates?.[String(tg.id)] ?? row.rates?.[tg.name] ?? 0
      );
    });
    setRates(initRates);

    const initWeights: Record<string, string> = {};
    allRoleNames.forEach(rn => {
      initWeights[rn] = String(
        row.role_weights?.[rn] ?? (rn === 'Supervisor' ? 0.25 : 1)
      );
    });
    setRoleWeights(initWeights);
    setNotes(row.notes || '');
    setDrawerOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const numericRates: Record<string, number> = {};
    Object.entries(rates).forEach(([k, v]) => {
      numericRates[k] = Number(v || 0);
    });

    const numericWeights: Record<string, number> = {};
    Object.entries(roleWeights).forEach(([k, v]) => {
      numericWeights[k] = Number(v || 1);
    });

    saveMutation.mutate(
      {
        id: editing?.id,
        payload: {
          effective_month: effectiveMonth,
          status,
          floor_pct: Number(floorPct || 50) / 100,
          cap_pct: Number(capPct || 120) / 100,
          max_payout_pct: Number(maxPayoutPct || 120) / 100,
          def_outlet_cap_mode: defOutletCapMode,
          def_outlet_cap_pct: Number(defOutletCapPct || 30) / 100,
          recon_excl_mode: reconExclMode,
          campaign_overlap_mode: overlapMode,
          rates: numericRates,
          role_weights: numericWeights,
          notes,
        },
      },
      {
        onSuccess: () => setDrawerOpen(false),
      }
    );
  };

  const approvedCount = settings.filter(s => s.status === 'Approved').length;
  const activeSetting =
    settings.find(s => s.status === 'Approved') || settings[0];

  const columns: TableColumn<CommissionSetting>[] = [
    {
      id: 'effective_month',
      label: 'Effective Month',
      render: val => <span className="font-semibold text-gray-900">{val}</span>,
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
      id: 'floor_pct',
      label: 'Floor / Cap / Max',
      render: (_v, row) => (
        <span className="text-xs text-gray-700">
          {fmtPct(row.floor_pct)} / {fmtPct(row.cap_pct)} /{' '}
          {fmtPct(row.max_payout_pct)}
        </span>
      ),
    },
    {
      id: 'def_outlet_cap_mode',
      label: 'Default Outlet Cap',
      render: (_v, row) => (
        <span className="text-xs text-gray-700">
          {row.def_outlet_cap_mode} ({fmtPct(row.def_outlet_cap_pct)})
        </span>
      ),
    },
    {
      id: 'recon_excl_mode',
      label: 'Returns Excl.',
      render: val => <span className="text-xs text-gray-700">{val}</span>,
    },
    {
      id: 'campaign_overlap_mode',
      label: 'Campaign Overlap',
      render: val => <span className="text-xs text-gray-700">{val}</span>,
    },
    {
      id: 'rates',
      label: 'Rates Configured',
      render: (_v, row) => (
        <span className="text-xs text-gray-600">
          {Object.keys(row.rates || {}).length} target groups
        </span>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      render: (_v, row) => (
        <div className="flex items-center gap-1">
          <EditButton onClick={() => openEdit(row)} tooltip="Edit setting" />
          {row.status !== 'Approved' && (
            <DeleteButton
              onClick={() => deleteMutation.mutate(row.id)}
              tooltip={`Delete setting ${row.effective_month}`}
              itemName={`Setting ${row.effective_month}`}
              confirmDelete={true}
            />
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <Box className="!mb-3 !flex !justify-between !items-center">
        <Box>
          <p className="!font-bold text-xl !text-gray-900">
            Commission Settings
          </p>
          <p className="!text-gray-500 text-sm">
            Versioned commission policy, target group rates, role weights, and
            leakage controls
          </p>
        </Box>
      </Box>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatsCard
          title="Total Versions"
          value={settings.length}
          icon={<Settings className="w-6 h-6" />}
          color="blue"
          isLoading={isLoading}
        />
        <StatsCard
          title="Approved Versions"
          value={approvedCount}
          icon={<CheckCircle className="w-6 h-6" />}
          color="green"
          isLoading={isLoading}
        />
        <StatsCard
          title="Active Floor / Cap"
          value={
            activeSetting
              ? `${fmtPct(activeSetting.floor_pct)} / ${fmtPct(activeSetting.cap_pct)}`
              : '50.0% / 120.0%'
          }
          icon={<Tune className="w-6 h-6" />}
          color="purple"
          isLoading={isLoading}
        />
        <StatsCard
          title="Target Groups"
          value={targetGroups.length}
          icon={<Layers className="w-6 h-6" />}
          color="amber"
          isLoading={isLoading}
        />
      </div>

      <Table
        data={filteredSettings}
        columns={columns}
        loading={isLoading}
        pagination={false}
        actions={
          <div className="flex justify-between w-full items-center flex-wrap gap-2">
            <div className="flex items-center flex-wrap gap-2">
              <SearchInput
                placeholder="Search Settings by Month or Notes"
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
                New Setting Version
              </Button>
            </div>
          </div>
        }
        emptyMessage="No commission settings versions yet. Create one to configure rates and policy."
      />

      <CustomDrawer
        open={drawerOpen}
        setOpen={setDrawerOpen}
        title={
          editing
            ? `Edit Commission Setting (${editing.effective_month})`
            : 'New Commission Setting Version'
        }
        size="large"
      >
        <form onSubmit={handleSave} className="p-5 flex flex-col gap-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Effective Month (YYYY-MM)"
              type="month"
              value={effectiveMonth}
              onChange={e => setEffectiveMonth(e.target.value)}
              required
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

          <div className="border border-gray-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">
              Achievement Policy (%)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="Floor Threshold (%)"
                type="number"
                value={floorPct}
                onChange={e => setFloorPct(e.target.value)}
              />
              <Input
                label="Achievement Cap (%)"
                type="number"
                value={capPct}
                onChange={e => setCapPct(e.target.value)}
              />
              <Input
                label="Max Payout (%)"
                type="number"
                value={maxPayoutPct}
                onChange={e => setMaxPayoutPct(e.target.value)}
              />
            </div>
          </div>

          <div className="border border-gray-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">
              Controls & Campaign Overlap
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Default Outlet Cap Mode"
                value={defOutletCapMode}
                onChange={e => setDefOutletCapMode(e.target.value as any)}
              >
                <MenuItem value="Off">Off</MenuItem>
                <MenuItem value="On">On</MenuItem>
                <MenuItem value="Show only">Show only</MenuItem>
              </Select>
              <Input
                label="Default Outlet Cap (%)"
                type="number"
                value={defOutletCapPct}
                onChange={e => setDefOutletCapPct(e.target.value)}
              />
              <Select
                label="Return / Recon Exclusion"
                value={reconExclMode}
                onChange={e => setReconExclMode(e.target.value as any)}
              >
                <MenuItem value="Off">Off</MenuItem>
                <MenuItem value="On">On</MenuItem>
                <MenuItem value="Show only">Show only</MenuItem>
              </Select>
              <Select
                label="Overlapping Campaigns Mode"
                value={overlapMode}
                onChange={e => setOverlapMode(e.target.value as any)}
              >
                <MenuItem value="Multiply">Multiply</MenuItem>
                <MenuItem value="Add">Add</MenuItem>
                <MenuItem value="Max">Max</MenuItem>
              </Select>
            </div>
          </div>

          <div className="border border-gray-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">
              Rate per Case by Target Group (TZS)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {targetGroups.map(tg => (
                <Input
                  key={tg.id}
                  label={`${tg.name} (${tg.code})`}
                  type="number"
                  value={rates[String(tg.id)] ?? '0'}
                  onChange={e =>
                    setRates(prev => ({
                      ...prev,
                      [String(tg.id)]: e.target.value,
                    }))
                  }
                  helperText={fmtTzs(Number(rates[String(tg.id)] || 0))}
                />
              ))}
              {targetGroups.length === 0 && (
                <p className="text-xs text-gray-500">
                  No Product Target Groups found.
                </p>
              )}
            </div>
          </div>

          <div className="border border-gray-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">
              Role Weights
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {allRoleNames.map(rn => (
                <Input
                  key={rn}
                  label={rn}
                  type="number"
                  inputProps={{ step: '0.05' }}
                  value={roleWeights[rn] ?? '1'}
                  onChange={e =>
                    setRoleWeights(prev => ({ ...prev, [rn]: e.target.value }))
                  }
                />
              ))}
            </div>
          </div>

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
              {editing ? 'Update Setting' : 'Save Setting'}
            </Button>
          </div>
        </form>
      </CustomDrawer>
    </>
  );
};

export default CommissionSettingsPage;
