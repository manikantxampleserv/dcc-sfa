import {
  Add,
  Block,
  CheckCircle,
  Download,
  Upload,
  Visibility,
} from '@mui/icons-material';
import {
  Alert,
  Avatar,
  Box,
  Checkbox,
  Chip,
  FormControlLabel,
  MenuItem,
  Typography,
} from '@mui/material';
import { useExportToExcel } from 'hooks/useImportExport';
import { usePermission } from 'hooks/usePermission';
import { useUsers } from 'hooks/useUsers';
import {
  useDeleteVisit,
  useExportVisits,
  useVisits,
  type Visit,
} from 'hooks/useVisits';
import {
  Calendar,
  Clock,
  MapPin,
  Route as RouteIcon,
  User,
  UserCheck,
  XCircle,
} from 'lucide-react';
import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActionButton, DeleteButton, EditButton } from 'shared/ActionButton';
import Button from 'shared/Button';
import DateRangeFilter from 'shared/DateRangeFilter';
import SearchInput from 'shared/SearchInput';
import Select from 'shared/Select';
import StatsCard from 'shared/StatsCard';
import Table, { type TableColumn } from 'shared/Table';
import { formatDate, formatDateTime } from 'utils/dateUtils';
import ImportVisit from './ImportVisit';
import ManageVisit from './ManageVisit';

const VisitLogging: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [salespersonFilter, setSalespersonFilter] = useState('all');
  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);
  const [showZeroVisits, setShowZeroVisits] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [timeFilter, setTimeFilter] = useState('all');
  const [customDateRange, setCustomDateRange] = useState({
    start: '',
    end: '',
  });
  const { isCreate, isUpdate, isDelete, isRead } = usePermission('visit');

  const {
    data: visitsResponse,
    isFetching,
    error,
  } = useVisits(
    {
      search,
      page,
      limit,
      status: statusFilter === 'all' ? undefined : statusFilter,
      sales_person_id:
        salespersonFilter === 'all' ? undefined : Number(salespersonFilter),
      time_filter: timeFilter !== 'all' ? timeFilter : undefined,
      start_date:
        timeFilter === 'custom' && customDateRange.start
          ? customDateRange.start
          : undefined,
      end_date:
        timeFilter === 'custom' && customDateRange.end
          ? customDateRange.end
          : undefined,
    },
    {
      enabled: isRead,
    }
  );

  const { data: usersResponse } = useUsers({
    page: 1,
    limit: 1000,
  });

  const visits = visitsResponse?.data || [];
  const users = usersResponse?.data || [];
  const totalCount = visitsResponse?.meta?.total || 0;
  const currentPage = (visitsResponse?.meta?.page || 1) - 1;

  const deleteVisitMutation = useDeleteVisit();
  const exportVisitsMutation = useExportVisits();

  const totalVisits = visitsResponse?.stats?.total_visits ?? 0;
  const activeVisits = visitsResponse?.stats?.active_visits ?? 0;
  const inactiveVisits = visitsResponse?.stats?.inactive_visits ?? 0;
  const newVisitsThisMonth = visitsResponse?.stats?.new_visits ?? 0;

  const handleCreateVisit = useCallback(() => {
    setSelectedVisit(null);
    setDrawerOpen(true);
  }, []);

  const handleEditVisit = useCallback((visit: Visit) => {
    setSelectedVisit(visit);
    setDrawerOpen(true);
  }, []);

  const handleViewVisit = useCallback(
    (visit: Visit) => {
      navigate(`/transactions/visits/${visit.id}`);
    },
    [navigate]
  );

  const handleDeleteVisit = useCallback(
    async (id: number) => {
      try {
        await deleteVisitMutation.mutateAsync(id);
      } catch (error) {
        console.error('Error deleting visit:', error);
      }
    },
    [deleteVisitMutation]
  );

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const handlePageChange = (newPage: number) => {
    setPage(newPage + 1);
  };

  const handleExportToExcel = useCallback(async () => {
    try {
      await exportVisitsMutation.mutateAsync({
        search: search || undefined,
        isActive:
          statusFilter === 'all'
            ? undefined
            : statusFilter === 'active'
              ? 'Y'
              : 'N',
        sales_person_id:
          salespersonFilter === 'all' ? undefined : Number(salespersonFilter),
        time_filter: timeFilter !== 'all' ? timeFilter : undefined,
        start_date:
          timeFilter === 'custom' && customDateRange.start
            ? customDateRange.start
            : undefined,
        end_date:
          timeFilter === 'custom' && customDateRange.end
            ? customDateRange.end
            : undefined,
      });
    } catch (error) {
      console.error('Error exporting visits:', error);
    }
  }, [
    exportVisitsMutation,
    search,
    statusFilter,
    salespersonFilter,
    timeFilter,
    customDateRange,
  ]);

  const getStatusColor = (status: string) => {
    const normalized = (status || '').toLowerCase();
    const colors = {
      planned: 'bg-blue-100 text-blue-800',
      started: 'bg-amber-100 text-amber-800',
      in_progress: 'bg-yellow-100 text-yellow-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    return (
      colors[normalized as keyof typeof colors] || 'bg-gray-100 text-gray-800'
    );
  };

  const getStatusLabel = (status: string) => {
    const normalized = (status || '').toLowerCase();
    const labels = {
      planned: 'Planned',
      started: 'Started',
      in_progress: 'In Progress',
      completed: 'Completed',
      cancelled: 'Cancelled',
    };
    return labels[normalized as keyof typeof labels] || status;
  };

  const formatVisitDuration = (row: Visit): string => {
    const hasEndTime = Boolean(row.check_out_time || row.end_time);
    let totalMinutes: number | null =
      hasEndTime && row.duration != null && row.duration >= 0
        ? row.duration
        : null;

    if (totalMinutes === null) {
      const startStr = row.check_in_time || row.start_time;
      const endStr = row.check_out_time || row.end_time;
      if (startStr) {
        const start = new Date(startStr);
        const end = endStr ? new Date(endStr) : new Date();
        if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
          const diffMs = end.getTime() - start.getTime();
          if (diffMs >= 0) {
            totalMinutes = Math.round(diffMs / 60000);
          }
        }
      }
    }

    if (totalMinutes === null) return '—';
    if (totalMinutes < 1) return '< 1 min';
    if (totalMinutes < 60) return `${totalMinutes} min`;

    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const formatTimeOnly = (dateStr?: string | null): string => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const visitColumns: TableColumn<Visit>[] = [
    {
      id: 'customer',
      label: 'Customer & Purpose',
      render: (_value, row) => (
        <Box
          onClick={() => handleViewVisit(row)}
          className="!flex !gap-2 !items-center cursor-pointer"
        >
          <Avatar
            alt={row.customer?.name || 'Customer'}
            className="!rounded !bg-primary-100 !text-primary-600"
          >
            <User className="w-5 h-5" />
          </Avatar>
          <Box>
            <Typography
              variant="body1"
              className="!text-gray-900 !leading-tight"
            >
              {row.customer?.name || 'Unknown Customer'}
            </Typography>
            {row.customer?.code && (
              <Typography
                variant="caption"
                className="!text-gray-500 !text-xs !block !mt-0.5"
              >
                {row.customer.code}
              </Typography>
            )}
          </Box>
        </Box>
      ),
    },
    {
      id: 'salesperson',
      label: 'Sales Person',
      render: (_value, row) => (
        <Box className="flex items-center gap-1">
          <UserCheck className="w-3 h-3 text-gray-400" />
          <span className="text-sm">
            {row.salesperson?.name || (
              <span className="text-sm italic text-gray-500">
                No Sales Person
              </span>
            )}
          </span>
        </Box>
      ),
    },
    {
      id: 'route_zone',
      label: 'Route & Zone',
      render: (_value, row) => (
        <Box>
          <Box className="flex items-center gap-1 mb-1">
            <RouteIcon className="w-3 h-3 text-gray-400" />
            <Typography variant="caption" className="!text-gray-600">
              {row.route?.name || 'No Route'}
            </Typography>
          </Box>
          <Box className="flex items-center gap-1">
            <MapPin className="w-3 h-3 text-gray-400" />
            <Typography variant="caption" className="!text-gray-600">
              {row.zone?.name || 'No Zone'}
            </Typography>
          </Box>
        </Box>
      ),
    },
    {
      id: 'visit_details',
      label: 'Visit Details',
      render: (_value, row) => {
        const visitDateTime =
          row.check_in_time || row.start_time || row.visit_date;

        return (
          <Box>
            {visitDateTime && (
              <Box className="flex items-center gap-1">
                <Calendar className="w-3 h-3 text-gray-400" />
                <Typography variant="caption" className="!text-gray-600">
                  {formatDateTime(visitDateTime)}
                </Typography>
              </Box>
            )}
          </Box>
        );
      },
    },
    {
      id: 'time_used',
      label: 'Time Used',
      render: (_value, row) => {
        const startTime = formatTimeOnly(row.check_in_time || row.start_time);
        const endTime = formatTimeOnly(row.check_out_time || row.end_time);
        const duration = formatVisitDuration(row);

        const hasEndTime = Boolean(row.check_out_time || row.end_time);

        return (
          <Box>
            <Typography variant="caption" className="!text-gray-700 !block">
              {hasEndTime ? `${startTime}-${endTime}` : `${startTime} - —`}
            </Typography>
            {hasEndTime && (
              <Typography variant="caption" className="!text-gray-500 !block">
                ({duration})
              </Typography>
            )}
          </Box>
        );
      },
    },
    {
      id: 'status',
      label: 'Status',
      render: (_value, row) => (
        <span
          className={`inline-flex px-2 py-1 text-xs capitalize font-semibold rounded-full ${getStatusColor(
            row.status || ''
          )}`}
        >
          {getStatusLabel(row.status || '')}
        </span>
      ),
    },
    {
      id: 'amount_collected',
      label: 'Invoice & Amount',
      render: (_value, row) => (
        <Box>
          <Typography variant="caption" className="!text-gray-600 !block">
            Invoice: {row.invoices_created || 0}
          </Typography>
          <Typography variant="caption" className="!text-gray-600 !block">
            Amount: {row.amount_collected || 'N/A'}
          </Typography>
        </Box>
      ),
    },
    {
      id: 'is_active',
      label: 'Active Status',
      render: is_active => (
        <Chip
          icon={is_active === 'Y' ? <CheckCircle /> : <Block />}
          label={is_active === 'Y' ? 'Active' : 'Inactive'}
          size="small"
          variant="outlined"
          color={is_active === 'Y' ? 'success' : 'error'}
        />
      ),
    },
    {
      id: 'createdate',
      label: 'Created Date',
      render: (_value, row) => formatDateTime(row.createdate),
    },
    ...(isRead || isUpdate || isDelete
      ? [
          {
            id: 'action',
            label: 'Actions',
            sortable: false,
            render: (_value: any, row: Visit) => (
              <div className="!flex !gap-2 !items-center">
                {isRead && (
                  <ActionButton
                    onClick={() => handleViewVisit(row)}
                    tooltip={`View visit for ${row.customer?.name}`}
                    icon={<Visibility fontSize="small" />}
                    color="info"
                  />
                )}
                {isUpdate && (
                  <EditButton
                    onClick={() => handleEditVisit(row)}
                    tooltip={`Edit visit for ${row.customer?.name}`}
                  />
                )}
                {isDelete && (
                  <DeleteButton
                    onClick={() => handleDeleteVisit(row.id)}
                    tooltip={`Delete visit for ${row.customer?.name}`}
                    itemName={`visit for ${row.customer?.name}`}
                    confirmDelete={true}
                  />
                )}
              </div>
            ),
          },
        ]
      : []),
  ];

  const salespeople = users;

  const filteredVisits = showZeroVisits
    ? visits
    : visits.filter(
        v =>
          (v.invoices_created ?? 0) > 0 || Number(v.amount_collected ?? 0) > 0
      );

  return (
    <>
      <Box className="!mb-3 !flex !justify-between !items-start sm:!items-center !flex-wrap !gap-3">
        <Box>
          <p className="!font-bold text-xl !text-gray-900">Visit Logging</p>
          <p className="!text-gray-500 text-sm">
            Manage customer visits, track activities, and monitor field
            operations
          </p>
        </Box>
        <DateRangeFilter
          timeFilter={timeFilter}
          setTimeFilter={val => {
            setTimeFilter(val);
            setPage(1);
          }}
          customDateRange={customDateRange}
          setCustomDateRange={val => {
            setCustomDateRange(val);
            setPage(1);
          }}
        />
      </Box>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatsCard
          title="Total Visits"
          value={totalVisits}
          icon={<User className="w-6 h-6" />}
          color="blue"
          isLoading={isFetching}
        />
        <StatsCard
          title="Active Visits"
          value={activeVisits}
          icon={<UserCheck className="w-6 h-6" />}
          color="green"
          isLoading={isFetching}
        />
        <StatsCard
          title="Inactive Visits"
          value={inactiveVisits}
          icon={<XCircle className="w-6 h-6" />}
          color="red"
          isLoading={isFetching}
        />
        <StatsCard
          title="New This Month"
          value={newVisitsThisMonth}
          icon={<Calendar className="w-6 h-6" />}
          color="purple"
          isLoading={isFetching}
        />
      </div>

      {error && (
        <Alert severity="error" className="!mb-4">
          Failed to load visits. Please try again.
        </Alert>
      )}

      <Table
        data={filteredVisits}
        columns={visitColumns}
        actions={
          isRead || isCreate ? (
            <div className="flex justify-between !items-center gap-2 flex-wrap w-full">
              <div className="flex gap-2 items-center flex-wrap">
                {isRead && (
                  <>
                    <SearchInput
                      placeholder="Search Visits"
                      value={search}
                      onChange={handleSearchChange}
                      debounceMs={400}
                      showClear={true}
                      fullWidth={false}
                      className="!min-w-80"
                    />
                    <Select
                      value={statusFilter}
                      onChange={e => {
                        setStatusFilter(e.target.value);
                        setPage(1);
                      }}
                      size="small"
                      disableClearable
                    >
                      <MenuItem value="all">All Status</MenuItem>
                      <MenuItem value="started">Started</MenuItem>
                      <MenuItem value="in_progress">In Progress</MenuItem>
                      <MenuItem value="completed">Completed</MenuItem>
                      <MenuItem value="planned">Planned</MenuItem>
                      <MenuItem value="cancelled">Cancelled</MenuItem>
                    </Select>

                    <Select
                      value={salespersonFilter}
                      onChange={e => {
                        setSalespersonFilter(e.target.value);
                        setPage(1);
                      }}
                      className="!min-w-60"
                      size="small"
                      disableClearable
                    >
                      <MenuItem value="all">All Sales Persons</MenuItem>
                      {salespeople.map(salesperson => (
                        <MenuItem
                          key={salesperson.id}
                          value={salesperson.id.toString()}
                        >
                          {salesperson.name}
                        </MenuItem>
                      ))}
                    </Select>

                    <Box className="flex items-center border border-gray-300 rounded bg-white px-2.5 h-[40px] hover:border-gray-400 transition-colors">
                      <FormControlLabel
                        control={
                          <Checkbox
                            size="small"
                            checked={showZeroVisits}
                            onChange={e => setShowZeroVisits(e.target.checked)}
                            className="!p-1"
                          />
                        }
                        label={
                          <Typography
                            variant="body2"
                            className="!text-gray-700 !text-sm !select-none"
                          >
                            Show Zero Visits
                          </Typography>
                        }
                        className="!m-0"
                      />
                    </Box>
                  </>
                )}
              </div>

              <div className="flex gap-2 items-center">
                {isRead && (
                  <Button
                    variant="outlined"
                    className="!capitalize"
                    startIcon={<Download />}
                    disabled={exportVisitsMutation.isPending}
                    onClick={handleExportToExcel}
                  >
                    {exportVisitsMutation.isPending ? 'Exporting...' : 'Export'}
                  </Button>
                )}
                <Button
                  variant="outlined"
                  className="!capitalize"
                  startIcon={<Upload />}
                  onClick={() => setImportModalOpen(true)}
                >
                  Import
                </Button>
                {isCreate && (
                  <Button
                    variant="contained"
                    className="!capitalize"
                    disableElevation
                    startIcon={<Add />}
                    onClick={handleCreateVisit}
                  >
                    Create
                  </Button>
                )}
              </div>
            </div>
          ) : (
            false
          )
        }
        getRowId={visit => visit.id}
        initialOrderBy="visit_date"
        loading={isFetching}
        totalCount={totalCount}
        page={currentPage}
        rowsPerPage={limit}
        isPermission={isRead}
        onPageChange={handlePageChange}
        emptyMessage={
          search
            ? `No visits found matching "${search}"`
            : 'No visits found in the system'
        }
      />

      <ManageVisit
        selectedVisit={selectedVisit}
        setSelectedVisit={setSelectedVisit}
        drawerOpen={drawerOpen}
        setDrawerOpen={setDrawerOpen}
      />

      <ImportVisit
        drawerOpen={importModalOpen}
        setDrawerOpen={setImportModalOpen}
      />
    </>
  );
};

export default VisitLogging;
