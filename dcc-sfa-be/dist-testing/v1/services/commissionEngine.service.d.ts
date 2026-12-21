export interface CommissionConfigResolved {
    settingId: number | null;
    effectiveMonth: string;
    policy: {
        floor: number;
        cap: number;
        maxp: number;
    };
    controls: {
        cap: 'Off' | 'On' | 'Show only';
        capPct: number;
        recon: 'Off' | 'On' | 'Show only';
        overlap: 'Multiply' | 'Add' | 'Max';
    };
    rates: Record<string, number>;
    roleWeights: Record<string, number>;
    campaigns: Array<{
        id: number;
        name: string;
        eff: string;
        end: string | null;
        tgs: string;
        where: string;
        min: number;
        m: number;
        scope: 'line' | 'route';
        sup: boolean;
    }>;
}
/**
 * Resolves the effective commission settings and active campaigns for a given YYYY-MM month.
 */
export declare function resolveCommissionConfig(month: string): Promise<CommissionConfigResolved>;
/**
 * Calculates the full monthly Route Sales Commission run from live SFA data.
 */
export declare function calculateCommissionForMonth(month: string): Promise<{
    cfg: CommissionConfigResolved;
    result: {
        month: string;
        rp: any[];
        ap: {
            own: number;
            defPct: number;
            allowed: number;
            over: number;
            counted: number;
            excluded: number;
            would: number;
            share: number;
            lineCounted: number;
            pool: number;
            cm: number;
            boost: number;
            w: number;
            bshare: number;
            net: number;
            bonus: number;
            routeId: number;
            tgId: number;
            empId: number;
            empCode: string;
            empName: string;
            empRole: string;
            N: number;
            D: number;
            R: number;
        }[];
        sp: any[];
        sups: {
            supId: number | null;
            code: string;
            name: string;
            zones: string[];
            routes: number;
            T: any;
            A: any;
            ach: number | null;
            qual: number;
            nlines: number;
            base: any;
            supBase: any;
            w: number;
            pay: number;
        }[];
        tot: {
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
        };
        checks: {
            l: string;
            a: number;
            b: number;
            ok: boolean;
        }[];
        invoiceLines: {
            date: string;
            invoiceNumber: string;
            routeId: number;
            route: string;
            zone: string;
            tgId: number;
            tg: string;
            empId: number;
            empCode: string;
            empName: string;
            customer: string;
            sku: string;
            qty: number;
            kind: "Normal" | "Default Outlet" | "Return";
        }[];
    };
}>;
//# sourceMappingURL=commissionEngine.service.d.ts.map