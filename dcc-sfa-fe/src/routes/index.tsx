import { Box, CircularProgress } from '@mui/material';
import ErrorBoundary from 'components/ErrorBoundary';
import ProtectedRoute from 'components/ProtectedRoute';
import { useMenuPermissions } from 'hooks/useMenuPermissions';
import Layout from 'layout';
import AIAssistant from 'pages/ai-assistant';
import Login from 'pages/auth/Login';
import PrivacyPolicy from 'pages/auth/PrivacyPolicy';
import ExecutiveDashboard from 'pages/dashboards/ExecutiveDashboard';
import GradingDashboard from 'pages/dashboards/GradingDashboard';
import SalesControlTower from 'pages/dashboards/SalesControlTower';
import ApiTokensPage from 'pages/masters/ApiTokens';
import AssetBrandsManagement from 'pages/masters/AssetBrands';
import AssetMaintenanceManagement from 'pages/masters/AssetMaintenance';
import AssetMasterManagement from 'pages/masters/AssetMaster';
import AssetDetailsPage from 'pages/masters/AssetMaster/AssetDetails';
import AssetMovementManagement from 'pages/masters/AssetMovement';
import AssetSubTypesPage from 'pages/masters/AssetSubTypes';
import AssetTypesManagement from 'pages/masters/AssetTypes';
import BatchLotsManagement from 'pages/masters/BatchLots';
import BatchLotDetail from 'pages/masters/BatchLots/BatchLotDetail';
import BrandsManagement from 'pages/masters/Brands';
import CitiesPage from 'pages/masters/City';
import CompaniesManagement from 'pages/masters/Companies';
import CompetitorActivityManagement from 'pages/masters/CompetitorActivity';
import CoolerSubTypesManagement from 'pages/masters/CoolerSubTypes';
import CoolerTypesManagement from 'pages/masters/CoolerTypes';
import Cooler360Page from 'pages/masters/Cooler360';
import CurrenciesManagement from 'pages/masters/Currencies';
import CustomerCategoryPage from 'pages/masters/CustomerCategory';
import CustomerChannelPage from 'pages/masters/CustomerChannel';
import CustomerComplaintsPage from 'pages/masters/CustomerComplaints';
import CustomerTypePage from 'pages/masters/CustomerType';
import DepotsManagement from 'pages/masters/Depot';
import DepotDetail from 'pages/masters/Depot/DepotDetail';
import DistrictsPage from 'pages/masters/District';
import InventoryItems from 'pages/masters/InvetoryItems';
import InventoryDetail from 'pages/masters/InvetoryItems/InventoryDetail';
import KpiTargetsManagement from 'pages/masters/KpiTargets';
import LoginHistoryPage from 'pages/masters/LoginHistory';
import OrganizationChart from 'pages/masters/OrganizationChart';
import OutletsManagement from 'pages/masters/Outlet';
import OutletDetail from 'pages/masters/Outlet/OutletDetail';
import OutletGroupsManagement from 'pages/masters/OutletGroups';
import PriceListsManagement from 'pages/masters/PriceLists';
import PriceListDetail from 'pages/masters/PriceLists/PriceListDetail';
import ProductCategoriesManagement from 'pages/masters/ProductCategories';
import ProductFlavoursManagement from 'pages/masters/ProductFlavours';
import ProductsManagement from 'pages/masters/Products';
import ProductDetail from 'pages/masters/Products/ProductDetail';
import ProductShelfLifeManagement from 'pages/masters/ProductShelfLife';
import ProductSubCategoriesManagement from 'pages/masters/ProductSubCategories';
import ProductTargetGroupsManagement from 'pages/masters/ProductTargetGroups';
import ProductTypesManagement from 'pages/masters/ProductTypes';
import ProductVolumesManagement from 'pages/masters/ProductVolumes';
import ProductWebOrdersManagement from 'pages/masters/ProductWebOrders';
import PromotionalMaterialsManagement from 'pages/masters/PromotionalMaterials';
import PromotionsManagement from 'pages/masters/Promotions';
import PromotionDetail from 'pages/masters/Promotions/PromotionDetail';
import RegionsPage from 'pages/masters/Region';
import RolePermissions from 'pages/masters/RolePermissions';
import RoutesManagement from 'pages/masters/Routes';
import RouteDetail from 'pages/masters/Routes/RouteDetail';
import RouteTypesManagement from 'pages/masters/RouteTypes';
import SalesBonusRulesManagement from 'pages/masters/SalesBonusRules';
import CommissionSettingsPage from 'pages/masters/CommissionSettings';
import CommissionCampaignsPage from 'pages/masters/CommissionCampaigns';
import CommissionRolesPage from 'pages/masters/CommissionRoles';
import CommissionRouteTargetsPage from 'pages/transactions/CommissionRouteTargets';
import CommissionRunPage from 'pages/transactions/CommissionRun';
import CommissionRoutePerformancePage from 'pages/reports/CommissionRoutePerformance';
import CommissionSalesmanPayoutPage from 'pages/reports/CommissionSalesmanPayout';
import CommissionSupervisorReportPage from 'pages/reports/CommissionSupervisorReport';
import CommissionSummaryReportPage from 'pages/reports/CommissionSummaryReport';
import SalesTargetGroupsManagement from 'pages/masters/SalesTargetGroups';
import SalesTargetsManagement from 'pages/masters/SalesTargets';
import StockMovementsManagement from 'pages/masters/StockMovements';
import StockTransferRequestsManagement from 'pages/masters/StockTransferRequests';
import SubUnitOfMeasurementManagement from 'pages/masters/SubUnitOfMeasurement';
import SurveyBuilder from 'pages/masters/SurveyBuilder';
import SurveyDetail from 'pages/masters/SurveyBuilder/SurveyDetail';
import TaxMasterPage from 'pages/masters/TaxMaster';
import UnitOfMeasurementManagement from 'pages/masters/UnitOfMeasurement';
import UpdatedPromotionsManagement from 'pages/masters/UpdatedPromotions';
import UpdatedPromotionDetail from 'pages/masters/UpdatedPromotions/UpdatedPromotionDetail';
import Users from 'pages/masters/Users';
import UserDetail from 'pages/masters/Users/UserDetail';
import VanStockManagement from 'pages/masters/VanStock';
import VehiclesManagement from 'pages/masters/Vehicles';
import WarehousesManagement from 'pages/masters/Warehouses';
import ZonesManagement from 'pages/masters/Zone';
import MobileErrorLogs from 'pages/MobileErrorLogs';
import NotFound from 'pages/NotFound';
import Profile from 'pages/Profile';
import AssetMovementStatusReport from 'pages/reports/AssetMovementStatusReport';
import AssetReport from 'pages/reports/AssetReport';
import AttendanceReports from 'pages/reports/AttendanceReports';
import AuditLogs from 'pages/reports/AuditLogs';
import CompetitorAnalysisReport from 'pages/reports/CompetitorAnalysisReport';
import CoolerInspectionsReport from 'pages/reports/CoolerInspectionsReport';
import CoolersReport from 'pages/reports/CoolersReport';
import CreditMemoReport from 'pages/reports/CreditMemoReport';
import CreditMemoDetail from 'pages/reports/CreditMemoReport/CreditMemoDetail';
import OrdersInvoicesReturnsReport from 'pages/reports/OrdersInvoicesReturnsReport';
import OutstandingCollectionReport from 'pages/reports/OutstandingCollectionReport';
import PromoEffectivenessReport from 'pages/reports/PromoEffectivenessReport';
import PromotionMaterialsIssuedReport from 'pages/reports/PromotionMaterialsIssuedReport';
import RegionTerritorySalesReport from 'pages/reports/RegionTerritorySalesReport';
import RepProductivityReport from 'pages/reports/RepProductivityReport';
import SalesVsTargetReport from 'pages/reports/SalesVsTargetReport';
import SurveyResponses from 'pages/reports/SurveyResponses';
import SurveyResponseDetail from 'pages/reports/SurveyResponses/SurveyResponseDetail';
import VisitFrequencyCompletionReport from 'pages/reports/VisitFrequencyCompletionReport';
import SalesmanControl from 'pages/SalesmanControl';
import EmailTemplates from 'pages/settings/EmailTemplates';
import ErrorLogs from 'pages/settings/ErrorLogs';
import Reconciliation from 'pages/settings/Reconciliation';
import ReconciliationDetail from 'pages/settings/Reconciliation/ReconciliationDetail';
import SettlementSheet from 'pages/settings/SettlementSheet';
import SettlementSheetDetail from 'pages/settings/SettlementSheet/SettlementSheetDetail';
import SystemSettings from 'pages/settings/SystemSettings';
import RepLocationTracking from 'pages/tracking/RepLocationTracking';
import RouteEffectiveness from 'pages/tracking/RouteEffectiveness';
import CoolerInspectionsManagement from 'pages/transactions/CoolerInspections';
import CoolerInspectionDetail from 'pages/transactions/CoolerInspections/CoolerInspectionDetail';
import CoolerInstallationsManagement from 'pages/transactions/CoolerInstallations';
import CoolerInstallationDetail from 'pages/transactions/CoolerInstallations/CoolerInstallationDetail';
import CreditNotesManagement from 'pages/transactions/CreditNotes';
import DeliveryScheduling from 'pages/transactions/DeliveryScheduling';
import InvoicesManagement from 'pages/transactions/Invoices';
import OrdersManagement from 'pages/transactions/Orders';
import OrderDetail from 'pages/transactions/Orders/OrderDetail';
import PaymentCollection from 'pages/transactions/PaymentCollection';
import PaymentDetail from 'pages/transactions/PaymentCollection/PaymentDetail';
import PromotionMaterialsIssueManagement from 'pages/transactions/PromotionMaterialsIssue';
import PromotionMaterialsIssueDetail from 'pages/transactions/PromotionMaterialsIssue/PromotionMaterialsIssueDetail';
import ReturnRequests from 'pages/transactions/ReturnRequests';
import ReturnRequestDetail from 'pages/transactions/ReturnRequests/ReturnRequestDetail';
import RouteAssignmentManagement from 'pages/transactions/RouteAssignment';
import RouteAssignmentDetail from 'pages/transactions/RouteAssignment/RouteAssignmentDetail';
import SurveyAnswers from 'pages/transactions/VisitLogging';
import VisitDetail from 'pages/transactions/VisitLogging/VisitDetail';
import AlertsReminders from 'pages/workflows/AlertsReminders';
import ApprovalSetup from 'pages/workflows/ApprovalSetup';
import ApprovalWorkflows from 'pages/workflows/ApprovalWorkflows';
import RouteExceptions from 'pages/workflows/RouteExceptions';
import React from 'react';
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from 'react-router-dom';
import PermissionGuard from 'shared/PermissionGuard';
import menuItems from '../mock/sidebar';

const RootRedirect = () => {
  const { filterMenuItems, isLoading } = useMenuPermissions();

  if (isLoading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        height="100vh"
      >
        <CircularProgress />
      </Box>
    );
  }

  const allowedItems = filterMenuItems(menuItems);

  const getFirstHref = (items: any[]): string | null => {
    for (const item of items) {
      if (item.href) return item.href;
      if (item.children && item.children.length > 0) {
        const childHref = getFirstHref(item.children);
        if (childHref) return childHref;
      }
    }
    return null;
  };

  const firstHref = getFirstHref(allowedItems);

  if (firstHref) {
    return <Navigate to={firstHref} replace />;
  }

  return <Navigate to="/login" replace />;
};

const router = createBrowserRouter(
  [
    {
      path: '/login',
      element: <Login />,
    },
    {
      path: '/privacy-policy',
      element: <PrivacyPolicy />,
    },
    {
      path: '/salesman-control',
      element: (
        <ProtectedRoute>
          <PermissionGuard module="user" action="read">
            <SalesmanControl />
          </PermissionGuard>
        </ProtectedRoute>
      ),
    },
    {
      path: '/mobile-error-logs',
      element: (
        <ProtectedRoute>
          <MobileErrorLogs />
        </ProtectedRoute>
      ),
    },
    {
      path: '/',
      element: (
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      ),
      errorElement: <ErrorBoundary showFallback />,
      children: [
        {
          path: '/',
          element: <RootRedirect />,
        },
        {
          path: '/ai-assistant',
          element: <AIAssistant />,
        },
        {
          path: '/dashboard/executive',
          element: (
            <PermissionGuard module="executive-dashboard" action="read">
              <ExecutiveDashboard />
            </PermissionGuard>
          ),
        },
        {
          path: '/dashboard/grading-dashboard',
          element: (
            <PermissionGuard module="grading-dashboard" action="read">
              <GradingDashboard />
            </PermissionGuard>
          ),
        },
        {
          path: '/dashboard/sales-control-tower',
          element: <SalesControlTower />,
        },

        {
          path: '/masters/organization-chart',
          element: (
            <PermissionGuard module="user" action="read">
              <OrganizationChart />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/brands',
          element: (
            <PermissionGuard module="brand" action="read">
              <BrandsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/company',
          element: (
            <PermissionGuard module="company" action="read">
              <CompaniesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/users',
          element: (
            <PermissionGuard module="user" action="read">
              <Users />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/users/:id',
          element: (
            <PermissionGuard module="user" action="read">
              <UserDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/roles',
          element: (
            <PermissionGuard module="role" action="read">
              <RolePermissions />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/depots',
          element: (
            <PermissionGuard module="depot" action="read">
              <DepotsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/depots/:id',
          element: (
            <PermissionGuard module="depot" action="read">
              <DepotDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/zones',
          element: (
            <PermissionGuard module="zone" action="read">
              <ZonesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/regions',
          element: (
            <PermissionGuard module="region" action="read">
              <RegionsPage />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/districts',
          element: (
            <PermissionGuard module="district" action="read">
              <DistrictsPage />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/cities',
          element: (
            <PermissionGuard module="city" action="read">
              <CitiesPage />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/currency',
          element: (
            <PermissionGuard module="currency" action="read">
              <CurrenciesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/routes',
          element: (
            <PermissionGuard module="route" action="read">
              <RoutesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/route-assignments',
          element: (
            <PermissionGuard module="route-assignment" action="read">
              <RouteAssignmentManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/route-assignments/:id',
          element: (
            <PermissionGuard module="route-assignment" action="read">
              <RouteAssignmentDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/routes/:id',
          element: (
            <PermissionGuard module="route" action="read">
              <RouteDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/route-types',
          element: (
            <PermissionGuard module="route-type" action="read">
              <RouteTypesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/outlets',
          element: (
            <PermissionGuard module="outlet" action="read">
              <OutletsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/outlets/:id',
          element: (
            <PermissionGuard module="outlet" action="read">
              <OutletDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/outlet-groups',
          element: (
            <PermissionGuard module="outlet-group" action="read">
              <OutletGroupsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/outlet-category',
          element: (
            <PermissionGuard module="outlet-category" action="read">
              <CustomerCategoryPage />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/outlet-type',
          element: (
            <PermissionGuard module="outlet-type" action="read">
              <CustomerTypePage />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/outlet-channel',
          element: (
            <PermissionGuard module="outlet-channel" action="read">
              <CustomerChannelPage />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/asset-types',
          element: (
            <PermissionGuard module="asset-type" action="read">
              <AssetTypesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/asset-brands',
          element: (
            <PermissionGuard module="asset-brand" action="read">
              <AssetBrandsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/asset-sub-types',
          element: (
            <PermissionGuard module="asset-sub-types" action="read">
              <AssetSubTypesPage />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/asset-master',
          element: (
            <PermissionGuard module="asset-master" action="read">
              <AssetMasterManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/asset-master/:id',
          element: (
            <PermissionGuard module="asset-master" action="read">
              <AssetDetailsPage />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/cooler-360',
          element: (
            <PermissionGuard module="asset-master" action="read">
              <Cooler360Page />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/cooler-360/:identifier',
          element: (
            <PermissionGuard module="asset-master" action="read">
              <Cooler360Page />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/cooler-360',
          element: (
            <PermissionGuard module="asset-master" action="read">
              <Cooler360Page />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/cooler-360/:identifier',
          element: (
            <PermissionGuard module="asset-master" action="read">
              <Cooler360Page />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/promotional-materials',
          element: (
            <PermissionGuard module="promotion-materials" action="read">
              <PromotionalMaterialsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/warehouses',
          element: (
            <PermissionGuard module="warehouse" action="read">
              <WarehousesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/vehicles',
          element: (
            <PermissionGuard module="vehicle" action="read">
              <VehiclesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/products',
          element: (
            <PermissionGuard module="product" action="read">
              <ProductsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/products/:id',
          element: (
            <PermissionGuard module="product" action="read">
              <ProductDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/batch-lots',
          element: (
            <PermissionGuard module="batch-lots" action="read">
              <BatchLotsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/batch-lots/:id',
          element: (
            <PermissionGuard module="batch-lots" action="read">
              <BatchLotDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/product-categories',
          element: (
            <PermissionGuard module="product-category" action="read">
              <ProductCategoriesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/product-sub-categories',
          element: (
            <PermissionGuard module="product-sub-category" action="read">
              <ProductSubCategoriesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/unit-of-measurement',
          element: (
            <PermissionGuard module="unit-of-measurement" action="read">
              <UnitOfMeasurementManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/sub-unit-of-measurement',
          element: (
            <PermissionGuard module="subunit-of-measurement" action="read">
              <SubUnitOfMeasurementManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/product-flavours',
          element: (
            <PermissionGuard module="product-flavour" action="read">
              <ProductFlavoursManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/product-volumes',
          element: (
            <PermissionGuard module="product-volume" action="read">
              <ProductVolumesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/product-shelf-life',
          element: (
            <PermissionGuard module="product-shelf-life" action="read">
              <ProductShelfLifeManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/product-types',
          element: (
            <PermissionGuard module="product-type" action="read">
              <ProductTypesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/product-target-groups',
          element: (
            <PermissionGuard module="product-target-group" action="read">
              <ProductTargetGroupsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/product-web-orders',
          element: (
            <PermissionGuard module="product-web-order" action="read">
              <ProductWebOrdersManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/inventory-items',
          element: (
            <PermissionGuard module="inventory-items" action="read">
              <InventoryItems />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/inventory-items/:id',
          element: (
            <PermissionGuard module="inventory-items" action="read">
              <InventoryDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/tax-master',
          element: (
            <PermissionGuard module="tax-master" action="read">
              <TaxMasterPage />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/cooler-types',
          element: (
            <PermissionGuard module="asset-type" action="read">
              <CoolerTypesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/cooler-sub-types',
          element: (
            <PermissionGuard module="asset-sub-types" action="read">
              <CoolerSubTypesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/price-lists',
          element: (
            <PermissionGuard module="pricelist" action="read">
              <PriceListsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/price-lists/:id',
          element: (
            <PermissionGuard module="pricelist" action="read">
              <PriceListDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/promotions',
          element: (
            <PermissionGuard module="promotions" action="read">
              <PromotionsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/promotional-materials',
          element: (
            <PermissionGuard module="promotion-materials" action="read">
              <PromotionalMaterialsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/promotions/:id',
          element: (
            <PermissionGuard module="promotions" action="read">
              <PromotionDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/updated-promotions',
          element: (
            <PermissionGuard module="promotions" action="read">
              <UpdatedPromotionsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/updated-promotions/:id',
          element: (
            <PermissionGuard module="promotions" action="read">
              <UpdatedPromotionDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/settings/login-history',
          element: (
            <PermissionGuard module="login-history" action="read">
              <LoginHistoryPage />
            </PermissionGuard>
          ),
        },
        {
          path: '/settings/reconciliation',
          element: (
            <PermissionGuard module="reconciliation" action="read">
              <Reconciliation />
            </PermissionGuard>
          ),
        },
        {
          path: '/settings/reconciliation/:id',
          element: (
            <PermissionGuard module="reconciliation" action="read">
              <ReconciliationDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/settings/settlement-sheet',
          element: (
            <PermissionGuard module="settlement-sheet" action="read">
              <SettlementSheet />
            </PermissionGuard>
          ),
        },
        {
          path: '/settings/settlement-sheet/:id',
          element: (
            <PermissionGuard module="settlement-sheet" action="read">
              <SettlementSheetDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/sales-target-groups',
          element: (
            <PermissionGuard module="sales-target-group" action="read">
              <SalesTargetGroupsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/sales-targets',
          element: (
            <PermissionGuard module="sales-target" action="read">
              <SalesTargetsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/sales-bonus-rules',
          element: (
            <PermissionGuard module="sales-bonus-rule" action="read">
              <SalesBonusRulesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/kpi-targets',
          element: (
            <PermissionGuard module="kpi-target" action="read">
              <KpiTargetsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/surveys',
          element: (
            <PermissionGuard module="survey" action="read">
              <SurveyBuilder />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/surveys/:id',
          element: (
            <PermissionGuard module="survey" action="read">
              <SurveyDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/masters/customer-complaints',
          element: (
            <PermissionGuard module="customer-complaint" action="read">
              <CustomerComplaintsPage />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/orders',
          element: (
            <PermissionGuard module="order" action="read">
              <OrdersManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/orders/:id',
          element: (
            <PermissionGuard module="order" action="read">
              <OrderDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/delivery',
          element: (
            <PermissionGuard module="delivery" action="read">
              <DeliveryScheduling />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/returns',
          element: (
            <PermissionGuard module="return" action="read">
              <ReturnRequests />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/returns/:id',
          element: (
            <PermissionGuard module="return" action="read">
              <ReturnRequestDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/payments',
          element: (
            <PermissionGuard module="payment" action="read">
              <PaymentCollection />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/payments/:id',
          element: (
            <PermissionGuard module="payment" action="read">
              <PaymentDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/invoices',
          element: (
            <PermissionGuard module="invoice" action="read">
              <InvoicesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/credit-notes',
          element: (
            <PermissionGuard module="credit-note" action="read">
              <CreditNotesManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/visits',
          element: (
            <PermissionGuard module="visit" action="read">
              <SurveyAnswers />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/visits/:id',
          element: (
            <PermissionGuard module="visit" action="read">
              <VisitDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/asset-movement',
          element: (
            <PermissionGuard module="asset-movement" action="read">
              <AssetMovementManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/competitor',
          element: (
            <PermissionGuard module="competitor" action="read">
              <CompetitorActivityManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/promotion-materials-issue',
          element: (
            <PermissionGuard module="promotion-materials-issue" action="read">
              <PromotionMaterialsIssueManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/promotion-materials-issue/:id',
          element: (
            <PermissionGuard module="promotion-materials-issue" action="read">
              <PromotionMaterialsIssueDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/maintenance',
          element: (
            <PermissionGuard module="maintenance" action="read">
              <AssetMaintenanceManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/installations',
          element: (
            <PermissionGuard module="installation" action="read">
              <CoolerInstallationsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/installations/:id',
          element: (
            <PermissionGuard module="installation" action="read">
              <CoolerInstallationDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/inspections',
          element: (
            <PermissionGuard module="inspection" action="read">
              <CoolerInspectionsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/inspections/:id',
          element: (
            <PermissionGuard module="inspection" action="read">
              <CoolerInspectionDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/stock-transfer',
          element: (
            <PermissionGuard module="stock-transfer" action="read">
              <StockTransferRequestsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/stock-movements',
          element: (
            <PermissionGuard module="stock-movement" action="read">
              <StockMovementsManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/transactions/van-stock',
          element: (
            <PermissionGuard module="van-stock" action="read">
              <VanStockManagement />
            </PermissionGuard>
          ),
        },
        {
          path: '/tracking/location',
          element: (
            <PermissionGuard module="report" action="read">
              <RepLocationTracking />
            </PermissionGuard>
          ),
        },
        {
          path: '/tracking/routes',
          element: (
            <PermissionGuard module="route-effectiveness" action="read">
              <RouteEffectiveness />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/orders',
          element: (
            <PermissionGuard module="report" action="read">
              <OrdersInvoicesReturnsReport />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/sales-target',
          element: (
            <PermissionGuard module="report" action="read">
              <SalesVsTargetReport />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/asset-status',
          element: (
            <PermissionGuard module="report" action="read">
              <AssetMovementStatusReport />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/visits',
          element: (
            <PermissionGuard module="report" action="read">
              <VisitFrequencyCompletionReport />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/promos',
          element: (
            <PermissionGuard module="report" action="read">
              <PromoEffectivenessReport />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/territory',
          element: (
            <PermissionGuard module="report" action="read">
              <RegionTerritorySalesReport />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/productivity',
          element: (
            <PermissionGuard module="report" action="read">
              <RepProductivityReport />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/competitor',
          element: (
            <PermissionGuard module="report" action="read">
              <CompetitorAnalysisReport />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/collection',
          element: (
            <PermissionGuard module="report" action="read">
              <OutstandingCollectionReport />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/attendance-history',
          element: (
            <PermissionGuard module="report" action="read">
              <AttendanceReports />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/audit-logs',
          element: (
            <PermissionGuard module="report" action="read">
              <AuditLogs />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/survey-responses',
          element: (
            <PermissionGuard module="survey" action="read">
              <SurveyResponses />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/survey-responses/:id',
          element: (
            <PermissionGuard module="survey" action="read">
              <SurveyResponseDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/cooler-inspections',
          element: (
            <PermissionGuard module="report" action="read">
              <CoolerInspectionsReport />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/coolers',
          element: (
            <PermissionGuard module="report" action="read">
              <CoolersReport />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/asset-report',
          element: (
            <PermissionGuard module="report" action="read">
              <AssetReport />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/promotion-materials-issued',
          element: (
            <PermissionGuard module="report" action="read">
              <PromotionMaterialsIssuedReport />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/credit-memo',
          element: (
            <PermissionGuard module="report" action="read">
              <CreditMemoReport />
            </PermissionGuard>
          ),
        },
        {
          path: '/reports/credit-memo/:id',
          element: (
            <PermissionGuard module="report" action="read">
              <CreditMemoDetail />
            </PermissionGuard>
          ),
        },
        {
          path: '/workflows/approvals',
          element: (
            <PermissionGuard module="approval" action="read">
              <ApprovalWorkflows />
            </PermissionGuard>
          ),
        },
        {
          path: '/workflows/approval-setup',
          element: (
            <PermissionGuard module="approval" action="read">
              <ApprovalSetup />
            </PermissionGuard>
          ),
        },
        {
          path: '/workflows/exceptions',
          element: (
            <PermissionGuard module="exception" action="read">
              <RouteExceptions />
            </PermissionGuard>
          ),
        },
        {
          path: '/workflows/alerts',
          element: (
            <PermissionGuard module="alert" action="read">
              <AlertsReminders />
            </PermissionGuard>
          ),
        },

        {
          path: '/settings/email-templates',
          element: (
            <PermissionGuard module="templates" action="read">
              <EmailTemplates />
            </PermissionGuard>
          ),
        },

        {
          path: '/settings/tokens',
          element: (
            <PermissionGuard module="token" action="read">
              <ApiTokensPage />
            </PermissionGuard>
          ),
        },
        {
          path: '/settings/system',
          element: (
            <PermissionGuard module="setting" action="read">
              <SystemSettings />
            </PermissionGuard>
          ),
        },
        {
          path: '/settings/error-logs',
          element: (
            <PermissionGuard module="setting" action="read">
              <ErrorLogs />
            </PermissionGuard>
          ),
        },
        {
          path: '/settings/mobile-error-logs',
          element: <MobileErrorLogs />,
        },
        {
          path: '/masters/commission-settings',
          element: <CommissionSettingsPage />,
        },
        {
          path: '/masters/commission-campaigns',
          element: <CommissionCampaignsPage />,
        },
        {
          path: '/masters/commission-roles',
          element: <CommissionRolesPage />,
        },
        {
          path: '/transactions/commission-targets',
          element: <CommissionRouteTargetsPage />,
        },
        {
          path: '/transactions/commission-run',
          element: <CommissionRunPage />,
        },
        {
          path: '/reports/commission-route-performance',
          element: <CommissionRoutePerformancePage />,
        },
        {
          path: '/reports/commission-salesman-payout',
          element: <CommissionSalesmanPayoutPage />,
        },
        {
          path: '/reports/commission-supervisor-report',
          element: <CommissionSupervisorReportPage />,
        },
        {
          path: '/reports/commission-summary',
          element: <CommissionSummaryReportPage />,
        },
        {
          path: '/profile',
          element: <Profile />,
        },
        {
          path: '*',
          element: <NotFound />,
        },
      ],
    },
  ],
  {
    future: {
      v7_startTransition: false,
      v7_relativeSplatPath: true,
    },
  }
);

const AppRouter: React.FC = () => {
  return <RouterProvider router={router} />;
};

export default AppRouter;
