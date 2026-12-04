import prisma from '../configs/prisma.client';

/**
 * @interface LogAssetActivityPayload
 * Defines parameters for logging an asset or cooler event for the Cooler 360 timeline.
 */
export interface LogAssetActivityPayload {
  assetId: number;
  coolerId?: number | null;
  eventType: 'movement' | 'verification' | 'inspection' | 'maintenance';
  title: string;
  description?: string | null;
  status?: string | null;
  locationName?: string | null;
  customerId?: number | null;
  depotId?: number | null;
  performedBy: number;
  performedByName?: string | null;
  cost?: number | null;
  temperature?: number | null;
  sourceTable?: string | null;
  sourceId?: number | null;
  meta?: any;
}

/**
 * Logs an activity entry in the asset_activities table to power the Cooler 360 timeline.
 *
 * @param {LogAssetActivityPayload} payload - The activity payload to log.
 * @param {any} [dbClient=prisma] - Optional database client or transaction client.
 * @returns {Promise<any>} The created asset activity record.
 */
export async function logAssetActivity(
  payload: LogAssetActivityPayload,
  dbClient: any = prisma
) {
  try {
    let userName = payload.performedByName;
    if (!userName && payload.performedBy) {
      const u = await dbClient.users.findUnique({
        where: { id: payload.performedBy },
        select: { name: true, user_role: { select: { name: true } } },
      });
      if (u) {
        userName = u.user_role?.name
          ? `${u.name} · ${u.user_role.name}`
          : u.name;
      }
    }

    const activity = await dbClient.asset_activities.create({
      data: {
        asset_id: payload.assetId,
        cooler_id: payload.coolerId || null,
        event_type: payload.eventType,
        event_date: new Date(),
        title: payload.title,
        description: payload.description || null,
        status: payload.status || null,
        location_name: payload.locationName || null,
        customer_id: payload.customerId || null,
        depot_id: payload.depotId || null,
        performed_by: payload.performedBy || 1,
        performed_by_name: userName || null,
        cost:
          payload.cost !== undefined && payload.cost !== null
            ? payload.cost
            : null,
        temperature:
          payload.temperature !== undefined && payload.temperature !== null
            ? payload.temperature
            : null,
        source_table: payload.sourceTable || null,
        source_id: payload.sourceId || null,
        meta_json: payload.meta ? JSON.stringify(payload.meta) : null,
        is_active: 'Y',
        createdate: new Date(),
        createdby: payload.performedBy || 1,
      },
    });

    return activity;
  } catch (error: any) {
    console.error('Error logging asset activity:', error?.message || error);
    return null;
  }
}

export interface SyncInspectionActivityPayload {
  assetId: number;
  coolerId: number;
  inspectionId: number;
  visitId?: number | null;
  isWorking?: string | null;
  temperature?: number | string | null;
  issues?: string | null;
  actionTaken?: string | null;
  actionRequired?: string | null;
  inspectionDate?: Date;
  locationName?: string | null;
  customerId?: number | null;
  depotId?: number | null;
  performedBy: number;
  isUpdate?: boolean;
}

/**
 * Creates or updates an inspection entry in asset_activities for Cooler 360.
 *
 * @param {SyncInspectionActivityPayload} payload - Inspection details to sync.
 * @param {any} [dbClient=prisma] - Optional database client or transaction client.
 * @returns {Promise<any>} The created or updated asset activity record.
 */
export async function syncInspectionAssetActivity(
  payload: SyncInspectionActivityPayload,
  dbClient: any = prisma
) {
  try {
    const isWorkingFlag =
      String(payload.isWorking || 'Y')
        .trim()
        .toUpperCase() === 'N'
        ? 'N'
        : 'Y';
    const activityStatus = isWorkingFlag === 'N' ? 'not_working' : 'working';
    const parsedTemp =
      payload.temperature !== undefined &&
      payload.temperature !== null &&
      payload.temperature !== ''
        ? Number(payload.temperature)
        : null;
    const validTemp =
      parsedTemp !== null && !Number.isNaN(parsedTemp) ? parsedTemp : null;

    const descParts = [
      validTemp !== null ? `Temp: ${validTemp}°C` : null,
      payload.issues ? `Issues: ${payload.issues}` : null,
      payload.actionTaken ? `Action: ${payload.actionTaken}` : null,
    ].filter(Boolean);
    const activityDesc =
      descParts.length > 0
        ? descParts.join(' · ')
        : 'Cooler inspection recorded';

    const existingActivity = payload.isUpdate
      ? await dbClient.asset_activities.findFirst({
          where: {
            source_table: 'cooler_inspections',
            source_id: payload.inspectionId,
            is_active: 'Y',
          },
        })
      : null;

    if (existingActivity) {
      return await dbClient.asset_activities.update({
        where: { id: existingActivity.id },
        data: {
          title: `Cooler Inspection (${isWorkingFlag === 'N' ? 'Not Working' : 'Working'})`,
          status: activityStatus,
          description: activityDesc,
          temperature: validTemp,
          event_date: payload.inspectionDate || new Date(),
        },
      });
    }

    return await logAssetActivity(
      {
        assetId: payload.assetId,
        coolerId: payload.coolerId,
        eventType: 'inspection',
        title: `Cooler Inspection (${isWorkingFlag === 'N' ? 'Not Working' : 'Working'})`,
        description: activityDesc,
        status: activityStatus,
        locationName: payload.locationName || null,
        customerId: payload.customerId || null,
        depotId: payload.depotId || null,
        performedBy: payload.performedBy || 1,
        temperature: validTemp,
        sourceTable: 'cooler_inspections',
        sourceId: payload.inspectionId,
        meta: {
          visit_id: payload.visitId || null,
          action_required: payload.actionRequired || 'N',
          is_working: isWorkingFlag,
        },
      },
      dbClient
    );
  } catch (error: any) {
    console.error(
      'Error syncing inspection asset activity:',
      error?.message || error
    );
    return null;
  }
}
