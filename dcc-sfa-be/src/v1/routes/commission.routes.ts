import { Router } from 'express';
import { authenticateToken } from '../../middlewares/auth.middleware';
import { commissionController } from '../controllers/commission.controller';

const router = Router();

router.use(authenticateToken);

router.get('/settings', commissionController.getSettings);
router.post('/settings', commissionController.createSetting);
router.put('/settings/:id', commissionController.updateSetting);
router.delete('/settings/:id', commissionController.deleteSetting);

router.get('/campaigns', commissionController.getCampaigns);
router.post('/campaigns', commissionController.createCampaign);
router.put('/campaigns/:id', commissionController.updateCampaign);
router.delete('/campaigns/:id', commissionController.deleteCampaign);

router.get('/org', commissionController.getOrgOverview);

router.get('/targets', commissionController.getRouteTargets);
router.post('/targets/bulk', commissionController.upsertRouteTargets);

router.get('/runs', commissionController.getRuns);
router.get('/runs/detail', commissionController.getRunByMonth);
router.post('/runs/calculate', commissionController.calculateRun);
router.post('/runs/approve', commissionController.approveRun);

router.get('/reports/route-performance', commissionController.getRoutePerformanceReport);
router.get('/reports/salesman-payout', commissionController.getSalesmanPayoutReport);
router.get('/reports/supervisor-commission', commissionController.getSupervisorCommissionReport);
router.get('/reports/summary', commissionController.getCommissionSummaryReport);

export default router;
