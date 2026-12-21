import { Download, Route, Save, Upload } from '@mui/icons-material';
import { Box } from '@mui/material';
import {
  useCommissionRouteTargets,
  useSaveRouteTargets,
} from 'hooks/useCommission';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import Button from 'shared/Button';
import { PopConfirm } from 'shared/DeleteConfirmation';
import Input from 'shared/Input';
import SearchInput from 'shared/SearchInput';
import StatsCard from 'shared/StatsCard';
import * as XLSX from 'xlsx';
import {
  defaultCommissionMonth,
  exportCommissionXlsx,
  fmtInt,
} from '../../commission/commissionUtils';

const CommissionRouteTargetsPage: React.FC = () => {
  const [month, setMonth] = useState(defaultCommissionMonth);
  const [search, setSearch] = useState('');
  const [draftMap, setDraftMap] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const { data, isLoading } = useCommissionRouteTargets(month);
  const saveMutation = useSaveRouteTargets(month);

  const routes = data?.routes || [];
  const targetGroups = data?.targetGroups || [];
  const targets = data?.targets || [];

  useEffect(() => {
    const next: Record<string, string> = {};
    targets.forEach(t => {
      next[`${t.route_id}:${t.product_target_group_id}`] = String(t.target_qty);
    });
    setDraftMap(next);
  }, [targets]);

  const filteredRoutes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return routes;
    return routes.filter(
      r =>
        r.code.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.zone.toLowerCase().includes(q)
    );
  }, [routes, search]);

  const totalTargetQty = useMemo(() => {
    return Object.values(draftMap).reduce(
      (sum, val) => sum + Number(val || 0),
      0
    );
  }, [draftMap]);

  const handleSaveAll = () => {
    const payload: Array<{
      route_id: number;
      product_target_group_id: number;
      target_qty: number;
    }> = [];

    routes.forEach(r => {
      targetGroups.forEach(tg => {
        const key = `${r.id}:${tg.id}`;
        const raw = draftMap[key];
        if (raw !== undefined && raw !== '') {
          payload.push({
            route_id: r.id,
            product_target_group_id: tg.id,
            target_qty: Math.max(0, Number(raw || 0)),
          });
        }
      });
    });

    if (payload.length === 0) {
      toast.info('No target values entered to save');
      return;
    }

    saveMutation.mutate(payload);
  };

  const handleDownloadSample = () => {
    const rows = routes.map(r => {
      const row: Record<string, any> = {
        Zone: r.zone,
        Route: r.code,
      };
      targetGroups.forEach(tg => {
        row[tg.name] = Number(draftMap[`${r.id}:${tg.id}`] || 0);
      });
      return row;
    });
    exportCommissionXlsx(`route_targets_${month}`, 'Route Targets', rows);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf);
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws);

      const routeByCode = new Map(
        routes.map(r => [r.code.trim().toLowerCase(), r.id])
      );
      const nextMap = { ...draftMap };
      let matched = 0;

      rows.forEach(row => {
        const rCode = String(row['Route'] || row['route'] || '')
          .trim()
          .toLowerCase();
        const routeId = routeByCode.get(rCode);
        if (!routeId) return;

        targetGroups.forEach(tg => {
          const val = row[tg.name] ?? row[tg.code];
          if (val !== undefined && val !== null && val !== '') {
            nextMap[`${routeId}:${tg.id}`] = String(Number(val) || 0);
            matched++;
          }
        });
      });

      setDraftMap(nextMap);
      toast.success(
        `Loaded ${matched} target cells from Excel. Click "Save Targets" to persist.`
      );
    } catch {
      toast.error('Failed to parse Excel file');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <>
      <Box className="!mb-3 !flex !justify-between !items-center flex-wrap gap-2">
        <Box>
          <p className="!font-bold text-xl !text-gray-900">Route Targets</p>
          <p className="!text-gray-500 text-sm">
            Monthly route × product target group case targets (edit inline or
            import from Excel)
          </p>
        </Box>
      </Box>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <StatsCard
          title="Active Routes"
          value={routes.length}
          icon={<Route className="w-6 h-6" />}
          color="blue"
          isLoading={isLoading}
        />
        <StatsCard
          title="Target Groups"
          value={targetGroups.length}
          icon={<Save className="w-6 h-6" />}
          color="purple"
          isLoading={isLoading}
        />
        <StatsCard
          title="Total Target Cases"
          value={fmtInt(totalTargetQty)}
          icon={<Save className="w-6 h-6" />}
          color="green"
          isLoading={isLoading}
        />
      </div>

      <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-4 flex flex-col gap-4">
        <div className="flex justify-between w-full items-center flex-wrap gap-2">
          <div className="flex items-center flex-wrap gap-2">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search route or zone..."
              debounceMs={250}
              showClear={true}
              fullWidth={false}
              className="!min-w-72"
            />
            <div className="w-52">
              <Input
                type="month"
                label="Target Month"
                value={month}
                onChange={e => setMonth(e.target.value)}
                size="small"
              />
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleImportFile}
            />
            <PopConfirm
              title="Export Route Targets Template"
              description="Export the current route targets matrix for this month to Excel?"
              onConfirm={handleDownloadSample}
              confirmText="Export"
              cancelText="Cancel"
              placement="top"
            >
              <Button
                variant="outlined"
                className="!capitalize"
                startIcon={<Download />}
              >
                Export
              </Button>
            </PopConfirm>
            <Button
              variant="outlined"
              className="!capitalize"
              startIcon={<Upload />}
              onClick={() => fileRef.current?.click()}
            >
              Import
            </Button>
            <Button
              variant="contained"
              className="!capitalize"
              startIcon={<Save />}
              loading={saveMutation.isPending}
              onClick={handleSaveAll}
            >
              Save Targets
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto border border-gray-200 rounded-lg">
          <table className="min-w-full text-xs">
            <thead className="bg-gray-50 text-gray-700 border-b border-gray-200">
              <tr>
                <th className="px-3 py-3 text-left font-semibold sticky left-0 z-10 w-[120px] min-w-[120px] bg-gray-50">
                  Zone
                </th>
                <th className="px-3 py-3 text-left font-semibold sticky left-[120px] z-10 bg-gray-50 border-r border-gray-200">
                  Route
                </th>
                {targetGroups.map(tg => (
                  <th
                    key={tg.id}
                    className="px-3 py-3 text-right font-semibold whitespace-nowrap"
                  >
                    {tg.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredRoutes.map(r => (
                <tr key={r.id} className="group hover:bg-gray-50">
                  <td className="px-3 py-2 text-gray-600 whitespace-nowrap sticky left-0 z-10 w-[120px] min-w-[120px] bg-white group-hover:bg-gray-50">
                    {r.zone}
                  </td>
                  <td className="px-3 py-2 font-semibold text-gray-900 whitespace-nowrap sticky left-[120px] z-10 bg-white group-hover:bg-gray-50 border-r border-gray-200">
                    {r.name}
                  </td>
                  {targetGroups.map(tg => {
                    const key = `${r.id}:${tg.id}`;
                    return (
                      <td key={tg.id} className="px-2 py-1.5 text-right">
                        <input
                          type="number"
                          min={0}
                          className="w-20 border border-gray-300 rounded px-2 py-1 text-right text-xs focus:outline-none focus:border-blue-500"
                          value={draftMap[key] ?? ''}
                          placeholder="0"
                          onChange={e =>
                            setDraftMap(prev => ({
                              ...prev,
                              [key]: e.target.value,
                            }))
                          }
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
              {filteredRoutes.length === 0 && (
                <tr>
                  <td
                    colSpan={2 + targetGroups.length}
                    className="px-4 py-8 text-center text-gray-500"
                  >
                    {isLoading ? 'Loading routes...' : 'No routes found.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default CommissionRouteTargetsPage;
