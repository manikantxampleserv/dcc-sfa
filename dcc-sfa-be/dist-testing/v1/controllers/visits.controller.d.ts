import { Request, Response } from 'express';
export declare const visitsController: {
    createVisits(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    bulkUpsertVisits(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    getAllVisits(req: any, res: any): Promise<any>;
    getVisitsById(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    updateVisits(req: any, res: any): Promise<any>;
    deleteVisits(req: any, res: any): Promise<any>;
    getCustomerVisitsBySalesperson(req: any, res: any): Promise<any>;
    getCoolerInspectionsForVisitedCustomers(req: any, res: any): Promise<any>;
    /**
     * @function exportVisits
     * @description Export filtered visits to Excel matching the Visit Report template
     * @param {any} req - Express request
     * @param {any} res - Express response
     */
    exportVisits(req: any, res: any): Promise<void>;
};
//# sourceMappingURL=visits.controller.d.ts.map