import { Request, Response } from 'express';
export declare const commissionController: {
    getSettings(_req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    createSetting(req: any, res: Response): Promise<Response<any, Record<string, any>>>;
    updateSetting(req: any, res: Response): Promise<Response<any, Record<string, any>>>;
    deleteSetting(req: any, res: Response): Promise<Response<any, Record<string, any>>>;
    getCampaigns(_req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    createCampaign(req: any, res: Response): Promise<Response<any, Record<string, any>>>;
    updateCampaign(req: any, res: Response): Promise<Response<any, Record<string, any>>>;
    deleteCampaign(req: any, res: Response): Promise<Response<any, Record<string, any>>>;
    getOrgOverview(_req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    getRouteTargets(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    upsertRouteTargets(req: any, res: Response): Promise<Response<any, Record<string, any>>>;
    getRuns(_req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    getRunByMonth(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    calculateRun(req: any, res: Response): Promise<Response<any, Record<string, any>>>;
    approveRun(req: any, res: Response): Promise<Response<any, Record<string, any>>>;
    getRoutePerformanceReport(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    getSalesmanPayoutReport(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    getSupervisorCommissionReport(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    getCommissionSummaryReport(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
};
//# sourceMappingURL=commission.controller.d.ts.map