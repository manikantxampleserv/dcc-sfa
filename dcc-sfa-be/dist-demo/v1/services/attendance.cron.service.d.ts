export declare class AttendanceCronService {
    static startAutoPunchOut(): void;
    static startMidnightStatusReset(): void;
    static performRequestLogsCleanup(): Promise<void>;
    static performErrorLogsCleanup(): Promise<void>;
    static performMobileErrorLogsCleanup(): Promise<void>;
    static performLoginHistoryCleanup(): Promise<void>;
    static startRequestLogsCleanup(): void;
    static stopAllCronJobs(): void;
}
//# sourceMappingURL=attendance.cron.service.d.ts.map