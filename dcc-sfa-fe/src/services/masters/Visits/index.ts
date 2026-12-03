import axiosInstance from 'configs/axio.config';
import type { ApiResponse } from '../../../types/api.types';

interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  unit?: string | null;
  quantity: number;
  unit_price: string;
  tax_amount?: string | null;
  total_amount: string;
  notes?: string | null;
}

interface VisitOrder {
  id: number;
  visit_id: number;
  order_number: string;
  status: string;
  order_date: string;
  payment_method: string;
  payment_terms?: string | null;
  subtotal: string;
  discount_amount?: string | null;
  tax_amount?: string | null;
  shipping_amount?: string | null;
  total_amount: string;
  order_items: OrderItem[];
}

interface VisitAttachment {
  id: number;
  visit_id: number;
  file_url: string;
  file_name?: string | null;
  file_type: string;
  description?: string | null;
}

interface VisitPayment {
  id: number;
  payment_number: string;
  payment_date?: string | null;
  method?: string | null;
  reference_number?: string | null;
  total_amount: string | number;
  slip_number?: string | null;
  notes?: string | null;
}

interface CompetitorActivity {
  id: number;
  brand_name: string;
  product_name?: string | null;
  observed_price?: string | number | null;
  promotion_details?: string | null;
  visibility_score?: number | null;
  image_url?: string | null;
  remarks?: string | null;
}

interface ProductFacing {
  id: number;
  product_id: number;
  facing_count: number;
  shelf_level?: string | null;
  image_url?: string | null;
  remarks?: string | null;
  product_facing_products?: {
    id: number;
    name: string;
    code?: string | null;
  } | null;
}

interface RouteException {
  id: number;
  exception_type: string;
  exception_reason?: string | null;
  exception_time?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  remarks?: string | null;
}

interface SurveyResponse {
  id: number;
  parent_id: number;
  submitted_at?: string | null;
  photo_url?: string | null;
  location?: string | null;
  surveys?: {
    id: number;
    title: string;
    category?: string | null;
  } | null;
  survey_responses_submitted_by_users?: {
    id: number;
    name: string;
  } | null;
  survey_answer_responses?: Array<{
    id: number;
    question_id?: number;
    answer_text?: string | null;
  }>;
}

interface Visit {
  invoices_created: number;
  id: number;
  customer_id: number;
  sales_person_id: number;
  route_id?: number | null;
  zones_id?: number | null;
  visit_date?: string | null;
  visit_time?: string | null;
  purpose?: string | null;
  status?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  duration?: number | null;
  start_latitude?: string | null;
  start_longitude?: string | null;
  end_latitude?: string | null;
  end_longitude?: string | null;
  check_in_time?: string | null;
  check_out_time?: string | null;
  orders_created?: number | null;
  amount_collected?: string | null;
  visit_notes?: string | null;
  customer_feedback?: string | null;
  next_visit_date?: string | null;
  is_active: string;
  createdate?: string | null;
  createdby: number;
  updatedate?: string | null;
  updatedby?: number | null;
  log_inst?: number | null;
  customer?: {
    id: number;
    name: string;
    code: string;
    type?: string | null;
    contact_person?: string | null;
    phone_number?: string | null;
    email?: string | null;
    address?: string | null;
    city?: string | null;
    state?: string | null;
    zipcode?: string | null;
    outstanding_amount: number;
    credit_limit: number;
    is_active: string;
  } | null;
  salesperson?: {
    id: number;
    name: string;
    email: string;
  } | null;
  route?: {
    id: number;
    name: string;
    code: string;
  } | null;
  zone?: {
    id: number;
    name: string;
    code: string;
  } | null;
  orders?: VisitOrder[] | null;
  visit_attachments?: VisitAttachment[] | null;
  payments?: VisitPayment[] | null;
  competitor_activity?: CompetitorActivity[] | null;
  product_facing?: ProductFacing[] | null;
  route_exceptions?: RouteException[] | null;
  survey_responses?: SurveyResponse[] | null;
}

interface ManageVisitPayload {
  customer_id: number;
  sales_person_id: number;
  route_id?: number;
  zones_id?: number;
  visit_date?: string;
  visit_time?: string;
  purpose?: string;
  status?: string;
  start_time?: string;
  end_time?: string;
  duration?: number;
  start_latitude?: string;
  start_longitude?: string;
  end_latitude?: string;
  end_longitude?: string;
  check_in_time?: string;
  check_out_time?: string;
  orders_created?: number;
  amount_collected?: string;
  visit_notes?: string;
  customer_feedback?: string;
  next_visit_date?: string;
  is_active?: string;
}

interface UpdateVisitPayload {
  customer_id?: number;
  sales_person_id?: number;
  route_id?: number;
  zones_id?: number;
  visit_date?: string;
  visit_time?: string;
  purpose?: string;
  status?: string;
  start_time?: string;
  end_time?: string;
  duration?: number;
  start_latitude?: string;
  start_longitude?: string;
  end_latitude?: string;
  end_longitude?: string;
  check_in_time?: string;
  check_out_time?: string;
  orders_created?: number;
  amount_collected?: string;
  visit_notes?: string;
  customer_feedback?: string;
  next_visit_date?: string;
  is_active?: string;
}

interface GetVisitsParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: string;
  customer_id?: number;
  sales_person_id?: number;
  route_id?: number;
  zones_id?: number;
  status?: string;
  visit_date?: string;
  time_filter?: string;
  start_date?: string;
  end_date?: string;
}

interface PaginationMeta {
  requestDuration: number;
  timestamp: string;
  current_page: number;
  total_pages: number;
  total_count: number;
  has_next: boolean;
  has_previous: boolean;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface VisitStats {
  totalVisits: number;
  active_visits: number;
  inactive_visits: number;
  new_visits: number;
}

/**
 * Fetch all visits with pagination and filters
 * @param params - Query parameters for filtering and pagination
 * @returns Promise<ApiResponse<Visit[]>>
 */
export const fetchVisits = async (
  params?: GetVisitsParams
): Promise<ApiResponse<Visit[]>> => {
  try {
    const response = await axiosInstance.get('/reports/visits', { params });
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Fetch visit by ID
 * @param id - Visit ID
 * @returns Promise<ApiResponse<Visit>>
 */
export const fetchVisitById = async (
  id: number
): Promise<ApiResponse<Visit>> => {
  try {
    const response = await axiosInstance.get(`/reports/visits/${id}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Create new visit (silent - no toast, used by React Query hooks)
 * @param visitData - Visit creation payload
 * @returns Promise<ApiResponse<Visit>>
 */
export const createVisit = async (
  visitData: ManageVisitPayload
): Promise<ApiResponse<Visit>> => {
  const response = await axiosInstance.post('/visits', visitData);
  return response.data;
};

/**
 * Update existing visit (silent - no toast, used by React Query hooks)
 * @param id - Visit ID
 * @param visitData - Visit update payload
 * @returns Promise<ApiResponse<Visit>>
 */
export const updateVisit = async (
  id: number,
  visitData: UpdateVisitPayload
): Promise<ApiResponse<Visit>> => {
  const response = await axiosInstance.put(`/reports/visits/${id}`, visitData);
  return response.data;
};

/**
 * Delete visit (silent - no toast, used by React Query hooks)
 * @param id - Visit ID
 * @returns Promise<ApiResponse<void>>
 */
export const deleteVisit = async (id: number): Promise<ApiResponse<void>> => {
  const response = await axiosInstance.delete(`/reports/visits/${id}`);
  return response.data;
};

/**
 * Export visits report to Excel matching the Visit Report template
 * @param params - Query parameters for filtering exported visits
 * @returns Promise<void>
 */
export const exportVisitsReport = async (
  params?: GetVisitsParams
): Promise<void> => {
  const queryParams = new URLSearchParams();
  if (params?.search) queryParams.append('search', params.search);
  if (params?.isActive) queryParams.append('isActive', params.isActive);
  if (params?.status) queryParams.append('status', params.status);
  if (params?.sales_person_id)
    queryParams.append('sales_person_id', params.sales_person_id.toString());
  if (params?.customer_id)
    queryParams.append('customer_id', params.customer_id.toString());
  if (params?.time_filter)
    queryParams.append('time_filter', params.time_filter);
  if (params?.start_date) queryParams.append('start_date', params.start_date);
  if (params?.end_date) queryParams.append('end_date', params.end_date);

  const response = await axiosInstance.get(
    `/reports/visits/export?${queryParams.toString()}`,
    { responseType: 'blob' }
  );

  const blob = new Blob([response.data], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `visits_export_${Date.now()}.xlsx`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export default {
  fetchVisits,
  fetchVisitById,
  createVisit,
  updateVisit,
  deleteVisit,
  exportVisitsReport,
};

export type {
  GetVisitsParams,
  ManageVisitPayload,
  UpdateVisitPayload,
  PaginationMeta,
  VisitStats,
  Visit,
};
