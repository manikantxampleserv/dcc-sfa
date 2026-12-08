import axiosInstance from 'configs/axio.config';

export interface CommissionSetting {
  id: number;
  effective_month: string;
  status: 'Draft' | 'Approved';
  floor_pct: number;
  cap_pct: number;
  max_payout_pct: number;
  def_outlet_cap_mode: 'Off' | 'On' | 'Show only';
  def_outlet_cap_pct: number;
  recon_excl_mode: 'Off' | 'On' | 'Show only';
  campaign_overlap_mode: 'Multiply' | 'Add' | 'Max';
  rates: Record<string, number>;
  role_weights: Record<string, number>;
  season?: Record<string, number>;
  notes?: string | null;
  approved_by?: number | null;
  approved_at?: string | null;
  createdate?: string;
}

export interface CommissionCampaign {
  id: number;
  name: string;
  effective_month: string;
  end_month?: string | null;
  status: 'Draft' | 'Approved';
  target_groups: string;
  scope_where: string;
  min_achievement: number;
  multiplier: number;
  scope_type: 'line' | 'route';
  applies_to_supervisor: boolean;
  notes?: string | null;
  createdate?: string;
}

export interface TargetGroupItem {
  id: number;
  name: string;
  code: string;
}

export interface CommissionRunTotals {
  invQty: number;
  posted: number;
  counted: number;
  excluded: number;
  would: number;
  N: number;
  D: number;
  R: number;
  T: number;
  basePool: number;
  boostPool: number;
  shares: number;
  salesRaw: number;
  sales: number;
  sup: number;
  bonus: number;
  payable: number;
  qual: number;
  nlines: number;
  boosted: number;
  linesOverCap: number;
  peopleOverCap: number;
}

export interface CommissionRunDetail {
  run: {
    id: number;
    month: string;
    status: 'Draft' | 'Approved';
    calculated_at?: string | null;
    approved_at?: string | null;
    approved_by?: number | null;
  };
  config: any;
  result: {
    month: string;
    rp: any[];
    ap: any[];
    sp: any[];
    sups: any[];
    tot: CommissionRunTotals;
    checks: Array<{ l: string; a: number; b: number; ok: boolean }>;
    invoiceLines?: any[];
  };
}

export const commissionService = {
  async getSettings() {
    const res = await axiosInstance.get('/commission/settings');
    return res.data.data as {
      settings: CommissionSetting[];
      targetGroups: TargetGroupItem[];
      roles: Array<{ id: number; name: string }>;
    };
  },

  async createSetting(payload: Partial<CommissionSetting>) {
    const res = await axiosInstance.post('/commission/settings', payload);
    return res.data;
  },

  async updateSetting(id: number, payload: Partial<CommissionSetting>) {
    const res = await axiosInstance.put(`/commission/settings/${id}`, payload);
    return res.data;
  },

  async deleteSetting(id: number) {
    const res = await axiosInstance.delete(`/commission/settings/${id}`);
    return res.data;
  },

  async getCampaigns() {
    const res = await axiosInstance.get('/commission/campaigns');
    return res.data.data as {
      campaigns: CommissionCampaign[];
      targetGroups: TargetGroupItem[];
      zones: Array<{ id: number; name: string; code: string }>;
      routes: Array<{ id: number; code: string; name: string }>;
    };
  },

  async createCampaign(payload: Partial<CommissionCampaign>) {
    const res = await axiosInstance.post('/commission/campaigns', payload);
    return res.data;
  },

  async updateCampaign(id: number, payload: Partial<CommissionCampaign>) {
    const res = await axiosInstance.put(
      `/commission/campaigns/${id}`,
      payload
    );
    return res.data;
  },

  async deleteCampaign(id: number) {
    const res = await axiosInstance.delete(`/commission/campaigns/${id}`);
    return res.data;
  },

  async getOrgOverview() {
    const res = await axiosInstance.get('/commission/org');
    return res.data.data as {
      zones: Array<{
        id: number;
        name: string;
        code: string;
        depot: string;
        supervisor: { id: number; name: string; code: string } | null;
        routesCount: number;
        routes: string[];
      }>;
      users: Array<{
        id: number;
        name: string;
        code: string;
        role: string;
        depot: string;
        weight: number;
      }>;
      roleWeights: Record<string, number>;
    };
  },

  async getRouteTargets(month: string) {
    const res = await axiosInstance.get('/commission/targets', {
      params: { month },
    });
    return res.data.data as {
      month: string;
      routes: Array<{
        id: number;
        code: string;
        name: string;
        zone: string;
        depot: string;
      }>;
      targetGroups: TargetGroupItem[];
      targets: Array<{
        id: number;
        route_id: number;
        product_target_group_id: number;
        target_qty: number;
      }>;
    };
  },

  async upsertRouteTargets(
    month: string,
    targets: Array<{
      route_id?: number;
      route_code?: string;
      product_target_group_id?: number;
      target_group_name?: string;
      target_qty: number;
    }>
  ) {
    const res = await axiosInstance.post('/commission/targets/bulk', {
      month,
      targets,
    });
    return res.data;
  },

  async getRuns() {
    const res = await axiosInstance.get('/commission/runs');
    return res.data.data as Array<{
      id: number;
      month: string;
      status: string;
      calculated_at?: string;
      approved_at?: string;
      tot?: CommissionRunTotals | null;
    }>;
  },

  async getRunDetail(month: string, includeLines = false) {
    const res = await axiosInstance.get('/commission/runs/detail', {
      params: { month, includeLines: includeLines ? 'true' : 'false' },
    });
    return (res.data.data || null) as CommissionRunDetail | null;
  },

  async calculateRun(month: string) {
    const res = await axiosInstance.post('/commission/runs/calculate', {
      month,
    });
    return res.data.data as CommissionRunDetail;
  },

  async approveRun(month: string) {
    const res = await axiosInstance.post('/commission/runs/approve', {
      month,
    });
    return res.data;
  },

  async getRoutePerformanceReport(params: {
    month: string;
    zone?: string;
    tg?: string;
    q?: string;
    search?: string;
  }) {
    const res = await axiosInstance.get(
      '/commission/reports/route-performance',
      { params }
    );
    return res.data.data;
  },

  async getSalesmanPayoutReport(params: {
    month: string;
    role?: string;
    search?: string;
  }) {
    const res = await axiosInstance.get('/commission/reports/salesman-payout', {
      params,
    });
    return res.data.data;
  },

  async getSupervisorCommissionReport(params: {
    month: string;
    search?: string;
  }) {
    const res = await axiosInstance.get(
      '/commission/reports/supervisor-commission',
      { params }
    );
    return res.data.data;
  },

  async getCommissionSummaryReport(month: string) {
    const res = await axiosInstance.get('/commission/reports/summary', {
      params: { month },
    });
    return res.data.data;
  },
};
