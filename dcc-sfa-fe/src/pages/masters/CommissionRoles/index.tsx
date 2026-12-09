import { Badge, Group, SupervisorAccount } from '@mui/icons-material';
import { Avatar, Box, Chip, MenuItem } from '@mui/material';
import { useCommissionOrg } from 'hooks/useCommission';
import React, { useMemo, useState } from 'react';
import SearchInput from 'shared/SearchInput';
import Select from 'shared/Select';
import StatsCard from 'shared/StatsCard';
import Table, { type TableColumn } from 'shared/Table';

const CommissionRolesPage: React.FC = () => {
  const { data, isLoading } = useCommissionOrg();
  const zones = data?.zones || [];
  const users = data?.users || [];
  const roleWeights = data?.roleWeights || {};

  const [staffSearch, setStaffSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [zonePage, setZonePage] = useState(0);
  const [staffPage, setStaffPage] = useState(0);
  const [zonePageSize, setZonePageSize] = useState(10);
  const [staffPageSize, setStaffPageSize] = useState(10);

  const roleList = useMemo(
    () => Array.from(new Set(users.map(u => u.role))).sort(),
    [users]
  );

  const filteredUsers = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    return users.filter(u => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (
        q &&
        !u.name.toLowerCase().includes(q) &&
        !u.code.toLowerCase().includes(q) &&
        !u.depot.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [users, staffSearch, roleFilter]);

  const zoneColumns: TableColumn<any>[] = [
    {
      id: 'name',
      label: 'Zone',
      render: (val, row) => (
        <div>
          <div className="font-semibold text-gray-900">{val}</div>
          <div className="text-xs text-gray-500">{row.code}</div>
        </div>
      ),
    },
    { id: 'depot', label: 'Depot' },
    {
      id: 'supervisor',
      label: 'Assigned Supervisor',
      render: val =>
        val ? (
          <div className="flex items-center gap-2">
            <Avatar variant="rounded" className="!bg-blue-200 !text-blue-600">
              {val.name
                .split(' ')
                .map((n: string) => n[0])
                .join('')
                .toUpperCase()
                .slice(0, 2)}
            </Avatar>
            <div>
              <div className="font-semibold text-gray-800">{val.name}</div>
              <div className="text-xs text-gray-500">{val.code}</div>
            </div>
          </div>
        ) : (
          <Chip
            size="small"
            label="Unassigned"
            color="warning"
            variant="outlined"
          />
        ),
    },
    {
      id: 'routesCount',
      label: 'Active Routes',
      render: (val, row) => {
        const list = row.routes || [];
        if (!val || list.length === 0) {
          return <span className="text-xs text-gray-400">0 routes</span>;
        }
        return (
          <span className="text-xs text-gray-700">
            <span className="font-semibold text-gray-900">{val}</span> (
            {list.slice(0, 4).join(', ')}
            {list.length > 4 ? '…' : ''})
          </span>
        );
      },
    },
  ];

  const userColumns: TableColumn<any>[] = [
    {
      id: 'name',
      label: 'Employee',
      render: (val, row) => (
        <div className="flex items-center gap-2">
          <Avatar variant="rounded" className="!bg-blue-200 !text-blue-600">
            {String(val || 'U')
              .split(' ')
              .map((n: string) => n[0])
              .join('')
              .toUpperCase()
              .slice(0, 2)}
          </Avatar>
          <div>
            <div className="font-semibold text-gray-900">{val}</div>
            <div className="text-xs text-gray-500">{row.code}</div>
          </div>
        </div>
      ),
    },
    {
      id: 'role',
      label: 'Role',
      render: val => <Chip size="small" label={val} variant="outlined" />,
    },
    { id: 'depot', label: 'Depot' },
    {
      id: 'weight',
      label: 'Commission Weight',
      render: val => (
        <span className="font-semibold text-blue-700">{val}x</span>
      ),
    },
  ];

  return (
    <>
      <Box className="!mb-3 !flex !justify-between !items-center">
        <Box>
          <p className="!font-bold text-xl !text-gray-900">
            Roles & Supervisors
          </p>
          <p className="!text-gray-500 text-sm">
            Zone-to-supervisor mapping and salesperson commission role weights
            from active Commission Settings
          </p>
        </Box>
      </Box>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <StatsCard
          title="Active Zones"
          value={zones.length}
          icon={<SupervisorAccount className="w-6 h-6" />}
          color="blue"
          isLoading={isLoading}
        />
        <StatsCard
          title="Active Staff"
          value={users.length}
          icon={<Group className="w-6 h-6" />}
          color="green"
          isLoading={isLoading}
        />
        <StatsCard
          title="Configured Role Weights"
          value={Object.keys(roleWeights).length}
          icon={<Badge className="w-6 h-6" />}
          color="purple"
          isLoading={isLoading}
        />
      </div>

      <div className="mb-4">
        <Table
          data={zones.slice(
            zonePage * zonePageSize,
            (zonePage + 1) * zonePageSize
          )}
          columns={zoneColumns}
          loading={isLoading}
          pagination={true}
          totalCount={zones.length}
          page={zonePage}
          rowsPerPage={zonePageSize}
          rowsPerPageOptions={[10, 25, 50, 100]}
          onRowsPerPageChange={size => {
            setZonePageSize(size);
            setZonePage(0);
          }}
          onPageChange={setZonePage}
          actions={
            <div className="flex justify-between w-full items-center">
              <p className="text-sm font-bold text-gray-800">
                Zone Supervisors
              </p>
            </div>
          }
        />
      </div>

      <Table
        data={filteredUsers.slice(
          staffPage * staffPageSize,
          (staffPage + 1) * staffPageSize
        )}
        columns={userColumns}
        loading={isLoading}
        pagination={true}
        totalCount={filteredUsers.length}
        page={staffPage}
        rowsPerPage={staffPageSize}
        rowsPerPageOptions={[10, 25, 50, 100]}
        onRowsPerPageChange={size => {
          setStaffPageSize(size);
          setStaffPage(0);
        }}
        onPageChange={setStaffPage}
        actions={
          <div className="flex justify-between w-full items-center flex-wrap gap-2">
            <p className="text-sm font-bold text-gray-800">
              Staff Role Weights
            </p>
            <div className="flex items-center flex-wrap gap-2">
              <SearchInput
                placeholder="Search Staff or Depot"
                value={staffSearch}
                onChange={setStaffSearch}
                debounceMs={300}
                showClear={true}
                fullWidth={false}
                className="!min-w-72"
              />
              <Select
                value={roleFilter}
                onChange={e => setRoleFilter(e.target.value)}
                size="small"
                disableClearable
              >
                <MenuItem value="all">All Roles</MenuItem>
                {roleList.map(r => (
                  <MenuItem key={r} value={r}>
                    {r}
                  </MenuItem>
                ))}
              </Select>
            </div>
          </div>
        }
      />
    </>
  );
};

export default CommissionRolesPage;
