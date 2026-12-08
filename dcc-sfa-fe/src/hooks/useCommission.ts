import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  commissionService,
  type CommissionCampaign,
  type CommissionSetting,
} from 'services/commission';
import { toast } from 'react-toastify';

export const commissionKeys = {
  all: ['commission'] as const,
  settings: () => [...commissionKeys.all, 'settings'] as const,
  campaigns: () => [...commissionKeys.all, 'campaigns'] as const,
  org: () => [...commissionKeys.all, 'org'] as const,
  targets: (month: string) => [...commissionKeys.all, 'targets', month] as const,
  runs: () => [...commissionKeys.all, 'runs'] as const,
  runDetail: (month: string, includeLines = false) =>
    [...commissionKeys.all, 'runDetail', month, includeLines] as const,
  routePerf: (params: Record<string, any>) =>
    [...commissionKeys.all, 'routePerf', params] as const,
  salesmanPayout: (params: Record<string, any>) =>
    [...commissionKeys.all, 'salesmanPayout', params] as const,
  supervisorComm: (params: Record<string, any>) =>
    [...commissionKeys.all, 'supervisorComm', params] as const,
  summary: (month: string) => [...commissionKeys.all, 'summary', month] as const,
};

export const useCommissionSettings = () =>
  useQuery({
    queryKey: commissionKeys.settings(),
    queryFn: () => commissionService.getSettings(),
  });

export const useSaveCommissionSetting = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id?: number;
      payload: Partial<CommissionSetting>;
    }) =>
      id
        ? commissionService.updateSetting(id, payload)
        : commissionService.createSetting(payload),
    onSuccess: res => {
      toast.success(res?.message || 'Setting saved');
      qc.invalidateQueries({ queryKey: commissionKeys.settings() });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to save setting');
    },
  });
};

export const useDeleteCommissionSetting = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => commissionService.deleteSetting(id),
    onSuccess: res => {
      toast.success(res?.message || 'Setting deleted');
      qc.invalidateQueries({ queryKey: commissionKeys.settings() });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to delete setting');
    },
  });
};

export const useCommissionCampaigns = () =>
  useQuery({
    queryKey: commissionKeys.campaigns(),
    queryFn: () => commissionService.getCampaigns(),
  });

export const useSaveCommissionCampaign = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id?: number;
      payload: Partial<CommissionCampaign>;
    }) =>
      id
        ? commissionService.updateCampaign(id, payload)
        : commissionService.createCampaign(payload),
    onSuccess: res => {
      toast.success(res?.message || 'Campaign saved');
      qc.invalidateQueries({ queryKey: commissionKeys.campaigns() });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to save campaign');
    },
  });
};

export const useDeleteCommissionCampaign = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => commissionService.deleteCampaign(id),
    onSuccess: res => {
      toast.success(res?.message || 'Campaign deleted');
      qc.invalidateQueries({ queryKey: commissionKeys.campaigns() });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to delete campaign');
    },
  });
};

export const useCommissionOrg = () =>
  useQuery({
    queryKey: commissionKeys.org(),
    queryFn: () => commissionService.getOrgOverview(),
  });

export const useCommissionRouteTargets = (month: string) =>
  useQuery({
    queryKey: commissionKeys.targets(month),
    queryFn: () => commissionService.getRouteTargets(month),
    enabled: Boolean(month),
  });

export const useSaveRouteTargets = (month: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      targets: Array<{
        route_id?: number;
        route_code?: string;
        product_target_group_id?: number;
        target_group_name?: string;
        target_qty: number;
      }>
    ) => commissionService.upsertRouteTargets(month, targets),
    onSuccess: res => {
      toast.success(res?.message || 'Route targets saved');
      qc.invalidateQueries({ queryKey: commissionKeys.targets(month) });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to save targets');
    },
  });
};

export const useCommissionRuns = () =>
  useQuery({
    queryKey: commissionKeys.runs(),
    queryFn: () => commissionService.getRuns(),
  });

export const useCommissionRunDetail = (month: string, includeLines = false) =>
  useQuery({
    queryKey: commissionKeys.runDetail(month, includeLines),
    queryFn: () => commissionService.getRunDetail(month, includeLines),
    enabled: Boolean(month),
  });

export const useCalculateCommissionRun = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (month: string) => commissionService.calculateRun(month),
    onSuccess: (_data, month) => {
      toast.success(`Commission calculated for ${month}`);
      qc.invalidateQueries({ queryKey: commissionKeys.all });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Calculation failed');
    },
  });
};

export const useApproveCommissionRun = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (month: string) => commissionService.approveRun(month),
    onSuccess: (_data, month) => {
      toast.success(`Commission run approved for ${month}`);
      qc.invalidateQueries({ queryKey: commissionKeys.all });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Approval failed');
    },
  });
};

export const useRoutePerformanceReport = (params: {
  month: string;
  zone?: string;
  tg?: string;
  q?: string;
  search?: string;
}) =>
  useQuery({
    queryKey: commissionKeys.routePerf(params),
    queryFn: () => commissionService.getRoutePerformanceReport(params),
    enabled: Boolean(params.month),
  });

export const useSalesmanPayoutReport = (params: {
  month: string;
  role?: string;
  search?: string;
}) =>
  useQuery({
    queryKey: commissionKeys.salesmanPayout(params),
    queryFn: () => commissionService.getSalesmanPayoutReport(params),
    enabled: Boolean(params.month),
  });

export const useSupervisorCommissionReport = (params: {
  month: string;
  search?: string;
}) =>
  useQuery({
    queryKey: commissionKeys.supervisorComm(params),
    queryFn: () => commissionService.getSupervisorCommissionReport(params),
    enabled: Boolean(params.month),
  });

export const useCommissionSummaryReport = (month: string) =>
  useQuery({
    queryKey: commissionKeys.summary(month),
    queryFn: () => commissionService.getCommissionSummaryReport(month),
    enabled: Boolean(month),
  });
