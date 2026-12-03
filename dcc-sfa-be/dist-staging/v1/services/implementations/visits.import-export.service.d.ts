import { ImportExportService } from '../base/import-export.service';
import { ColumnDefinition } from '../../../types/import-export.types';
export declare class VisitsImportExportService extends ImportExportService<any> {
    protected modelName: "visits";
    protected displayName: string;
    protected uniqueFields: never[];
    protected searchFields: string[];
    private validationCache;
    protected masterTableConfigs: {
        masterTable: any;
        masterKey: string;
        masterDisplayFields: string[];
        sheetName: string;
        description: string;
    }[];
    protected columns: ColumnDefinition[];
    protected getSampleData(): Promise<any[]>;
    protected getColumnDescription(key: string): string;
    protected transformDataForExport(data: any[]): Promise<any[]>;
    protected checkDuplicate(data: any, tx?: any): Promise<string | null>;
    protected validateForeignKeys(data: any, tx?: any): Promise<string | null>;
    protected prepareDataForImport(data: any, userId: number, tx?: any): Promise<any>;
    protected updateExisting(data: any, userId: number, tx?: any): Promise<any>;
    protected updateExistingDirect(data: any, userId: number): Promise<any>;
    /**
     * @method exportToExcel
     * @description Export visits to Excel matching the Visit Report sample format with date range & filter support
     * @param {any} options - Export query and filter options
     * @returns {Promise<Buffer>} Excel file buffer
     */
    exportToExcel(options?: any): Promise<Buffer>;
}
//# sourceMappingURL=visits.import-export.service.d.ts.map