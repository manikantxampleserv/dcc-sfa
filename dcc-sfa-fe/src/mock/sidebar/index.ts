import type { IconType } from 'react-icons';
import {
  MdAssessment,
  MdAssignment,
  MdBarChart,
  MdBuild,
  MdBusiness,
  MdCategory,
  MdDashboard,
  MdEmail,
  MdFolder,
  MdLocalShipping,
  MdLocationOn,
  MdMap,
  MdNotifications,
  MdPhoneAndroid,
  MdReceipt,
  MdSettings,
  MdShoppingCart,
  MdSmartToy,
  MdStore,
  MdTrendingUp,
  MdWarehouse,
} from 'react-icons/md';

export interface MenuItem {
  id: string;
  label: string;
  icon?: IconType;
  children?: MenuItem[];
  href?: string;
}

const isLocalOrStaging =
  import.meta.env.MODE === 'development' ||
  import.meta.env.MODE === 'staging' ||
  import.meta.env.MODE === 'demo';

const menuItems: MenuItem[] = [
  {
    id: 'dashboards',
    label: 'Dashboards',
    children: [
      {
        id: 'executive-dashboard',
        label: 'Executive Dashboard',
        icon: MdDashboard,
        href: '/dashboard/executive',
      },
      {
        id: 'grading-dashboard',
        label: 'Grading Dashboard',
        icon: MdBarChart,
        href: '/dashboard/grading-dashboard',
      },
      {
        id: 'sales-control-tower',
        label: 'Sales Control Tower',
        icon: MdTrendingUp,
        href: '/dashboard/sales-control-tower',
      },
    ],
  },
  ...(isLocalOrStaging
    ? [
        {
          id: 'ai-assistant-group',
          label: 'AI Assistant',
          children: [
            {
              id: 'ai-assistant',
              label: 'Ask Assistant',
              icon: MdSmartToy,
              href: '/ai-assistant',
            },
          ],
        },
      ]
    : []),
  {
    id: 'masters',
    label: 'Masters',
    children: [
      {
        id: 'organization-setup',
        label: 'Organization Setup',
        icon: MdBusiness,
        children: [
          ...(isLocalOrStaging
            ? [
                {
                  id: 'organization-chart',
                  label: 'Organization Chart',
                  href: '/masters/organization-chart',
                },
              ]
            : []),
          {
            id: 'user-master',
            label: 'User Master',
            href: '/masters/users',
          },
          {
            id: 'role-permission',
            label: 'Role & Permission Setup',
            href: '/masters/roles',
          },
          { id: 'depots', label: 'Depots', href: '/masters/depots' },
          { id: 'zones', label: 'Zones', href: '/masters/zones' },
          { id: 'region-master', label: 'Regions', href: '/masters/regions' },
          {
            id: 'district-master',
            label: 'Districts',
            href: '/masters/districts',
          },
          { id: 'city-master', label: 'Cities', href: '/masters/cities' },
          { id: 'currency', label: 'Currency', href: '/masters/currency' },
        ],
      },
      {
        id: 'operations-logistics',
        label: 'Operations & Logistics',
        icon: MdLocalShipping,
        children: [
          {
            id: 'vehicle-master',
            label: 'Vehicle Master',
            href: '/masters/vehicles',
          },
          {
            id: 'asset-types',
            label: 'Asset Types',
            href: '/masters/asset-types',
          },
          {
            id: 'asset-brands',
            label: 'Asset Brands',
            href: '/masters/asset-brands',
          },
          {
            id: 'asset-sub-types',
            label: 'Asset Sub Types',
            href: '/masters/asset-sub-types',
          },
          {
            id: 'asset-master',
            label: 'Asset Master',
            href: '/masters/asset-master',
          },
          {
            id: 'promotional-materials',
            label: 'Promotional Materials',
            href: '/masters/promotional-materials',
          },
          {
            id: 'route-types',
            label: 'Route Types',
            href: '/masters/route-types',
          },
          { id: 'routes', label: 'Routes', href: '/masters/routes' },
        ],
      },
      {
        id: 'customer-outlet-management',
        label: 'Outlet Management',
        icon: MdStore,
        children: [
          {
            id: 'outlet-type',
            label: 'Outlet Type',
            href: '/masters/outlet-type',
          },
          {
            id: 'outlet-channel',
            label: 'Outlet Channel',
            href: '/masters/outlet-channel',
          },
          {
            id: 'outlet-category',
            label: 'Outlet Category',
            href: '/masters/outlet-category',
          },
          {
            id: 'outlet-master',
            label: 'Outlet Master',
            href: '/masters/outlets',
          },
          {
            id: 'outlet-groups',
            label: 'Outlet Groups',
            href: '/masters/outlet-groups',
          },
        ],
      },
      {
        id: 'product-pricing-setup',
        label: 'Product & Pricing Setup',
        icon: MdCategory,
        children: [
          {
            id: 'brands',
            label: 'Brands',
            href: '/masters/brands',
          },
          {
            id: 'product-categories',
            label: 'Categories',
            href: '/masters/product-categories',
          },
          {
            id: 'product-sub-categories',
            label: 'Sub Categories',
            href: '/masters/product-sub-categories',
          },
          {
            id: 'unit-of-measurement',
            label: 'Unit of Measurement',
            href: '/masters/unit-of-measurement',
          },
          {
            id: 'product-flavours',
            label: 'Flavours',
            href: '/masters/product-flavours',
          },
          {
            id: 'product-volumes',
            label: 'Volumes',
            href: '/masters/product-volumes',
          },
          {
            id: 'product-shelf-life',
            label: 'Shelf Life',
            href: '/masters/product-shelf-life',
          },
          {
            id: 'product-types',
            label: 'Product Types',
            href: '/masters/product-types',
          },
          {
            id: 'product-target-groups',
            label: 'Product Target Groups',
            href: '/masters/product-target-groups',
          },
          {
            id: 'product-web-orders',
            label: 'Web Orders',
            href: '/masters/product-web-orders',
          },
          {
            id: 'tax-master',
            label: 'Tax Master',
            href: '/masters/tax-master',
          },
          {
            id: 'product-catalog',
            label: 'Product Catalog',
            href: '/masters/products',
          },
          {
            id: 'pricelists',
            label: 'Price List Management',
            href: '/masters/price-lists',
          },
        ],
      },
      {
        id: 'sales-planning-targets',
        label: 'Sales Planning & Targets',
        icon: MdTrendingUp,
        children: [
          {
            id: 'sales-target-groups',
            label: 'Sales Target Groups',
            href: '/masters/sales-target-groups',
          },
          {
            id: 'sales-targets',
            label: 'Sales Targets',
            href: '/masters/sales-targets',
          },
          {
            id: 'kpi-targets',
            label: 'KPI Targets',
            href: '/masters/kpi-targets',
          },
          {
            id: 'sales-bonus-rules',
            label: 'Sales Bonus Rules',
            href: '/masters/sales-bonus-rules',
          },
        ],
      },
      {
        id: 'sales-commission-setup',
        label: 'Sales Commission Setup',
        icon: MdSettings,
        children: [
          {
            id: 'commission-settings',
            label: 'Commission Settings',
            href: '/masters/commission-settings',
          },
          {
            id: 'commission-campaigns',
            label: 'Commission Campaigns',
            href: '/masters/commission-campaigns',
          },
          {
            id: 'commission-roles',
            label: 'Roles & Supervisors',
            href: '/masters/commission-roles',
          },
        ],
      },
      {
        id: 'feedback-engagement',
        label: 'Feedback & Engagement',
        icon: MdAssignment,
        children: [
          {
            id: 'survey-templates',
            label: 'Survey Templates',
            href: '/masters/surveys',
          },
          {
            id: 'customer-complaints',
            label: 'Customer Complaints',
            href: '/masters/customer-complaints',
          },
          {
            id: 'promotions',
            label: 'Promotions',
            href: '/masters/promotions',
          },
        ],
      },
    ],
  },
  {
    id: 'transactions',
    label: 'Transactions',
    children: [
      {
        id: 'sales-operations',
        label: 'Sales Operations',
        icon: MdShoppingCart,
        children: [
          {
            id: 'order-entry',
            label: 'Order Entry',
            href: '/transactions/orders',
          },
          {
            id: 'invoice-management',
            label: 'Invoice Management',
            href: '/transactions/invoices',
          },
          {
            id: 'inventory-items',
            label: 'Inventory Items',
            href: '/masters/inventory-items',
          },
          {
            id: 'payment-collection',
            label: 'Payment Collection',
            href: '/transactions/payments',
          },
        ],
      },
      {
        id: 'asset-cooler-management',
        label: 'Asset & Cooler Management',
        icon: MdBuild,
        children: [
          {
            id: 'asset-movement',
            label: 'Asset Movement',
            href: '/transactions/asset-movement',
          },
          {
            id: 'asset-maintenance',
            label: 'Asset Maintenance',
            href: '/transactions/maintenance',
          },
          {
            id: 'cooler-installations',
            label: 'Cooler Installations',
            href: '/transactions/installations',
          },
          {
            id: 'cooler-inspections',
            href: '/transactions/inspections',
            label: 'Cooler Inspections',
          },
          {
            id: 'cooler-360',
            label: 'Cooler 360',
            href: '/transactions/cooler-360',
          },
        ],
      },
      {
        id: 'van-warehouse-stock',
        label: 'Van & Stock Operations',
        icon: MdWarehouse,
        children: [
          {
            id: 'van-stock',
            label: 'Van Stock Load/Unload',
            href: '/transactions/van-stock',
          },
          {
            id: 'stock-movements',
            label: 'Stock Movements',
            href: '/transactions/stock-movements',
          },
        ],
      },
      {
        id: 'field-visit-market',
        label: 'Field Visit & Market Activities',
        icon: MdLocationOn,
        children: [
          {
            id: 'visit-logging',
            label: 'Visit Logging',
            href: '/transactions/visits',
          },
          {
            id: 'route-assignments',
            label: 'Route Assignment',
            href: '/masters/route-assignments',
          },
          {
            id: 'competitor-activity',
            label: 'Competitor Activity',
            href: '/transactions/competitor',
          },
          {
            id: 'promotion-materials-issue',
            label: 'Promotion Materials Issue',
            href: '/transactions/promotion-materials-issue',
          },
        ],
      },
      {
        id: 'sales-commission-trx',
        label: 'Sales Commission',
        icon: MdTrendingUp,
        children: [
          {
            id: 'commission-route-targets',
            label: 'Route Targets',
            href: '/transactions/commission-targets',
          },
          {
            id: 'commission-run',
            label: 'Commission Run',
            href: '/transactions/commission-run',
          },
        ],
      },
    ],
  },
  {
    id: 'tracking',
    label: 'Tracking',
    children: [
      {
        id: 'rep-location',
        label: 'Rep Location Tracking',
        icon: MdMap,
        href: '/tracking/location',
      },
      // {
      //   id: 'route-effectiveness',
      //   label: 'Route Effectiveness',
      //   icon: MdRoute,
      //   href: '/tracking/routes',
      // },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    children: [
      {
        id: 'orders-invoices-returns',
        label: 'Orders, Invoices, Returns',
        icon: MdReceipt,
        href: '/reports/orders',
      },
      {
        id: 'sales-vs-target',
        label: 'Sales vs Target',
        icon: MdTrendingUp,
        href: '/reports/sales-target',
      },
      // {
      //   id: 'asset-movement-status',
      //   label: 'Asset Movement/Status',
      //   icon: MdSwapHoriz,
      //   href: '/reports/asset-status',
      // },
      // {
      //   id: 'visit-frequency',
      //   label: 'Visit Frequency/Completion',
      //   icon: MdLocationOn,
      //   href: '/reports/visits',
      // },
      // {
      //   id: 'promo-effectiveness',
      //   label: 'Promo Effectiveness',
      //   icon: MdAttachMoney,
      //   href: '/reports/promos',
      // },
      // {
      //   id: 'region-territory',
      //   label: 'Region/Territory Sales',
      //   icon: MdMap,
      //   href: '/reports/territory',
      // },
      // {
      //   id: 'rep-productivity',
      //   label: 'Rep Productivity',
      //   icon: MdPeople,
      //   href: '/reports/productivity',
      // },
      // {
      //   id: 'competitor-analysis',
      //   label: 'Competitor Analysis',
      //   icon: MdBarChart,
      //   href: '/reports/competitor',
      // },
      // {
      //   id: 'outstanding-collection',
      //   label: 'Outstanding & Collection',
      //   icon: MdPayment,
      //   href: '/reports/collection',
      // },
      {
        id: 'attendance-history',
        label: 'Attendance History',
        icon: MdAssignment,
        href: '/reports/attendance-history',
      },
      {
        id: 'activity-logs',
        label: 'Audit Logs',
        icon: MdFolder,
        href: '/reports/audit-logs',
      },
      {
        id: 'survey-responses',
        label: 'Survey Responses',
        icon: MdAssignment,
        href: '/reports/survey-responses',
      },
      {
        id: 'cooler-inspections',
        label: "Daily Cooler's Inspections",
        icon: MdBuild,
        href: '/reports/cooler-inspections',
      },
      {
        id: 'coolers-report',
        label: 'Coolers Report',
        icon: MdBuild,
        href: '/reports/coolers',
      },
      {
        id: 'asset-report',
        label: 'Asset Report',
        icon: MdAssessment,
        href: '/reports/asset-report',
      },
      {
        id: 'promotion-materials-issued',
        label: 'Promotion Materials Issued',
        icon: MdAssessment,
        href: '/reports/promotion-materials-issued',
      },
      {
        id: 'credit-memo-report',
        label: 'Credit Memo Report',
        icon: MdReceipt,
        href: '/reports/credit-memo',
      },
      {
        id: 'commission-route-performance',
        label: 'Commission: Route Performance',
        icon: MdTrendingUp,
        href: '/reports/commission-route-performance',
      },
      {
        id: 'commission-salesman-payout',
        label: 'Commission: Salesman Payout',
        icon: MdAssessment,
        href: '/reports/commission-salesman-payout',
      },
      {
        id: 'commission-supervisor-report',
        label: 'Commission: Supervisor Report',
        icon: MdAssessment,
        href: '/reports/commission-supervisor-report',
      },
      {
        id: 'commission-summary-report',
        label: 'Commission: Summary',
        icon: MdBarChart,
        href: '/reports/commission-summary',
      },
    ],
  },
  {
    id: 'workflows',
    label: 'Workflows',
    children: [
      {
        id: 'approval-setup',
        label: 'Approval Setup',
        icon: MdSettings,
        href: '/workflows/approval-setup',
      },
      {
        id: 'approval-requests',
        label: 'Approval Requests',
        icon: MdNotifications,
        href: '/workflows/approvals',
      },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    children: [
      {
        id: 'email-templates',
        label: 'Email Templates',
        icon: MdEmail,
        href: '/settings/email-templates',
      },
      {
        id: 'login-history',
        label: 'Login History',
        icon: MdAssignment,
        href: '/settings/login-history',
      },
      {
        id: 'reconciliation',
        label: 'Reconciliation',
        icon: MdAssignment,
        href: '/settings/reconciliation',
      },
      {
        id: 'settlement-sheet',
        label: 'Settlement Sheet',
        icon: MdReceipt,
        href: '/settings/settlement-sheet',
      },
      {
        id: 'api-tokens',
        label: 'API Tokens',
        icon: MdSettings,
        href: '/settings/tokens',
      },
      {
        id: 'system-settings',
        label: 'System Settings',
        icon: MdSettings,
        href: '/settings/system',
      },
      {
        id: 'error-logs',
        label: 'Error Logs',
        icon: MdAssignment,
        href: '/settings/error-logs',
      },
      {
        id: 'mobile-error-logs',
        label: 'Mobile Error Logs',
        icon: MdPhoneAndroid,
        href: '/settings/mobile-error-logs',
      },
    ],
  },
];

export default menuItems;
