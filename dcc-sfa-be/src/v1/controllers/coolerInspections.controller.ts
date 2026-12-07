import { Request, Response } from 'express';
import { paginate } from '../../utils/paginate';
import prisma from '../../configs/prisma.client';
import { deleteFile, uploadFile } from '../../utils/blackbaze';
import { getTimeFilter } from '../../utils/dateFilters';
import { syncInspectionAssetActivity } from '../../utils/assetActivity.util';

interface CoolerInspectionSerialized {
  id: number;
  cooler_id: number;
  visit_id?: number | null;
  inspected_by: number;
  inspection_date?: string | null;
  temperature?: number | null;
  is_working: string;
  issues?: string | null;
  images?: string[] | null;
  latitude?: number | null;
  longitude?: number | null;
  action_required: string;
  action_taken?: string | null;
  next_inspection_due?: string | null;
  is_active: string;
  createdate?: string | null;
  createdby: number;
  updatedate?: string | null;
  updatedby?: number | null;
  cooler?: {
    id: number;
    code: string;
    brand?: string | null;
    model?: string | null;
    asset_master?: {
      id: number;
      name: string;
      serial_number: string;
    } | null;
    customer?: {
      id: number;
      name: string;
      code?: string | null;
    } | null;
  } | null;
  inspector?: {
    id: number;
    name: string;
    email: string;
    profile_image?: string | null;
  } | null;
  visit?: {
    id: number;
    visit_date?: string | null;
    customer?: {
      id: number;
      name: string;
      code?: string | null;
    } | null;
  } | null;
}

const serializeCoolerInspection = (
  inspection: any
): CoolerInspectionSerialized => ({
  id: inspection.id,
  cooler_id: inspection.cooler_id,
  visit_id: inspection.visit_id,
  inspected_by: inspection.inspected_by,
  inspection_date: inspection.inspection_date?.toISOString(),
  temperature: inspection.temperature ? Number(inspection.temperature) : null,
  is_working: inspection.is_working,
  issues: inspection.issues,
  images: inspection.images ? JSON.parse(inspection.images) : null,
  latitude: inspection.latitude ? Number(inspection.latitude) : null,
  longitude: inspection.longitude ? Number(inspection.longitude) : null,
  action_required: inspection.action_required,
  action_taken: inspection.action_taken,
  next_inspection_due: inspection.next_inspection_due?.toISOString(),
  is_active: inspection.is_active,
  createdate: inspection.createdate?.toISOString(),
  createdby: inspection.createdby,
  updatedate: inspection.updatedate?.toISOString(),
  updatedby: inspection.updatedby,
  cooler: inspection.coolers
    ? {
        id: inspection.coolers.id,
        code: inspection.coolers.code,
        brand: inspection.coolers.brand,
        model: inspection.coolers.model,
        asset_master: inspection.coolers.cooler_asset_master
          ? {
              id: inspection.coolers.cooler_asset_master.id,
              name: inspection.coolers.cooler_asset_master.name,
              serial_number:
                inspection.coolers.cooler_asset_master.serial_number,
            }
          : null,
        customer: inspection.coolers.coolers_customers
          ? {
              id: inspection.coolers.coolers_customers.id,
              name: inspection.coolers.coolers_customers.name,
              code: inspection.coolers.coolers_customers.code,
            }
          : null,
      }
    : null,
  inspector: inspection.users
    ? {
        id: inspection.users.id,
        name: inspection.users.name,
        email: inspection.users.email,
        profile_image: inspection.users.profile_image,
      }
    : null,
  visit: inspection.visits
    ? {
        id: inspection.visits.id,
        visit_date: inspection.visits.visit_date?.toISOString(),
        customer: inspection.visits.visit_customers
          ? {
              id: inspection.visits.visit_customers.id,
              name: inspection.visits.visit_customers.name,
              code: inspection.visits.visit_customers.code,
            }
          : null,
      }
    : null,
});

export const coolerInspectionsController = {
  async createCoolerInspection(req: any, res: any) {
    try {
      const data = req.body;

      if (!data.cooler_id) {
        return res.status(400).json({ message: 'Cooler ID is required' });
      }
      if (!data.inspected_by) {
        return res.status(400).json({ message: 'Inspector ID is required' });
      }

      let imageUrls: string[] = [];
      if (req.files && Array.isArray(req.files) && req.files.length > 0) {
        for (const file of req.files) {
          const fileName = `cooler-inspections/${Date.now()}-${file.originalname}`;
          const imageUrl = await uploadFile(
            file.buffer,
            fileName,
            file.mimetype
          );
          imageUrls.push(imageUrl);
        }
      }

      const inspection = await prisma.cooler_inspections.create({
        data: {
          cooler_id: parseInt(data.cooler_id),
          visit_id: data.visit_id ? parseInt(data.visit_id) : null,
          inspected_by: parseInt(data.inspected_by),
          inspection_date: data.inspection_date
            ? new Date(data.inspection_date)
            : new Date(),
          temperature: data.temperature ? parseFloat(data.temperature) : null,
          is_working: data.is_working || 'Y',
          issues: data.issues || null,
          images: imageUrls.length > 0 ? JSON.stringify(imageUrls) : null,
          latitude: data.latitude ? parseFloat(data.latitude) : null,
          longitude: data.longitude ? parseFloat(data.longitude) : null,
          action_required: data.action_required || 'N',
          action_taken: data.action_taken || null,
          next_inspection_due: data.next_inspection_due
            ? new Date(data.next_inspection_due)
            : null,
          is_active: data.is_active || 'Y',
          createdby:
            req.user?.id || (data.createdby ? parseInt(data.createdby) : 1),
          log_inst: data.log_inst ? parseInt(data.log_inst) : 1,
          createdate: new Date(),
        },
        include: {
          coolers: {
            select: {
              id: true,
              code: true,
              brand: true,
              model: true,
              serial_number: true,
              capacity: true,
              asset_master_id: true,
              cooler_asset_master: {
                select: {
                  id: true,
                  name: true,
                  serial_number: true,
                },
              },
              coolers_customers: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                },
              },
            },
          },
          users: {
            select: {
              id: true,
              name: true,
              email: true,
              profile_image: true,
            },
          },
          visits: {
            select: {
              id: true,
              visit_date: true,
              visit_customers: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                },
              },
            },
          },
        },
      });

      /** Keep cooler and asset_master last_scanned_date updated */
      const inspDate = data.inspection_date
        ? new Date(data.inspection_date)
        : new Date();
      const actingUserId =
        req.user?.id || (data.createdby ? parseInt(data.createdby) : 1);

      await prisma.coolers.update({
        where: { id: parseInt(data.cooler_id) },
        data: {
          last_scanned_date: inspDate,
          updatedate: new Date(),
          updatedby: actingUserId,
        },
      });

      const linkedAssetMasterId =
        inspection.coolers?.cooler_asset_master?.id ||
        (inspection.coolers as any)?.asset_master_id;

      if (linkedAssetMasterId) {
        await prisma.asset_master.update({
          where: { id: linkedAssetMasterId },
          data: {
            last_scanned_date: inspDate,
            last_read_by: actingUserId,
            updatedate: new Date(),
            updatedby: actingUserId,
          },
        });

        await syncInspectionAssetActivity({
          assetId: linkedAssetMasterId,
          coolerId: inspection.cooler_id,
          inspectionId: inspection.id,
          visitId: inspection.visit_id,
          isWorking: inspection.is_working,
          temperature: inspection.temperature ? Number(inspection.temperature) : null,
          issues: inspection.issues,
          actionTaken: inspection.action_taken,
          actionRequired: inspection.action_required,
          inspectionDate: inspDate,
          customerId:
            inspection.visits?.visit_customers?.id ||
            inspection.coolers?.coolers_customers?.id ||
            null,
          performedBy: inspection.inspected_by || actingUserId,
        });
      }

      res.status(201).json({
        message: 'Cooler inspection created successfully',
        data: serializeCoolerInspection(inspection),
      });
    } catch (error: any) {
      console.error('Create Cooler Inspection Error:', error);
      res.status(500).json({ message: error.message });
    }
  },

  async getCoolerInspections(req: Request, res: Response) {
    try {
      const {
        page,
        limit,
        search,
        isActive,
        isWorking,
        actionRequired,
        cooler_id,
        inspected_by,
        user_id,
        inspector_id,
        visit_id,
        time_filter,
        start_date,
        end_date,
        inspection_date_from,
        inspection_date_to,
      } = req.query;

      const page_num = page ? parseInt(page as string, 10) : 1;
      const limit_num = limit ? parseInt(limit as string, 10) : 10;
      const searchLower = search
        ? (search as string).toLowerCase().trim()
        : '';

      const inspectorFilter = inspector_id || inspected_by || user_id;

      const timeBasedDateFilter = getTimeFilter(
        time_filter as string | undefined,
        start_date as string | undefined,
        end_date as string | undefined
      );

      const filters: any = {
        ...(searchLower && {
          OR: [
            { issues: { contains: searchLower } },
            { action_taken: { contains: searchLower } },
            { coolers: { code: { contains: searchLower } } },
            { coolers: { brand: { contains: searchLower } } },
            { coolers: { model: { contains: searchLower } } },
            { coolers: { serial_number: { contains: searchLower } } },
            {
              coolers: {
                cooler_asset_master: {
                  name: { contains: searchLower },
                },
              },
            },
            {
              coolers: {
                cooler_asset_master: {
                  serial_number: { contains: searchLower },
                },
              },
            },
            {
              coolers: {
                coolers_customers: {
                  name: { contains: searchLower },
                },
              },
            },
            {
              coolers: {
                coolers_customers: {
                  code: { contains: searchLower },
                },
              },
            },
            { users: { name: { contains: searchLower } } },
            { users: { email: { contains: searchLower } } },
          ],
        }),
        ...(isActive !== undefined &&
          isActive !== null &&
          isActive !== '' && {
            is_active: isActive as string,
          }),
        ...(isWorking !== undefined &&
          isWorking !== null &&
          isWorking !== '' && {
            is_working: isWorking as string,
          }),
        ...(actionRequired !== undefined &&
          actionRequired !== null &&
          actionRequired !== '' && {
            action_required: actionRequired as string,
          }),
        ...(cooler_id !== undefined &&
          cooler_id !== null &&
          cooler_id !== '' && {
            cooler_id: parseInt(cooler_id as string, 10),
          }),
        ...(inspectorFilter !== undefined &&
          inspectorFilter !== null &&
          inspectorFilter !== '' && {
            inspected_by: parseInt(inspectorFilter as string, 10),
          }),
        ...(visit_id !== undefined &&
          visit_id !== null &&
          visit_id !== '' && {
            visit_id:
              visit_id === 'null' ? null : parseInt(visit_id as string, 10),
          }),
        ...(timeBasedDateFilter
          ? { inspection_date: timeBasedDateFilter }
          : inspection_date_from || inspection_date_to
            ? {
                inspection_date: {
                  ...(inspection_date_from && {
                    gte: new Date(inspection_date_from as string),
                  }),
                  ...(inspection_date_to && {
                    lte: new Date(inspection_date_to as string),
                  }),
                },
              }
            : undefined),
      };

      const totalInspections = await prisma.cooler_inspections.count();
      const activeInspections = await prisma.cooler_inspections.count({
        where: {
          is_active: 'Y',
        },
      });
      const inactiveInspections = await prisma.cooler_inspections.count({
        where: {
          is_active: 'N',
        },
      });

      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

      const newInspectionsThisMonth = await prisma.cooler_inspections.count({
        where: {
          createdate: {
            gte: startOfMonth,
            lte: endOfMonth,
          },
        },
      });

      const stats = {
        total_inspections: totalInspections,
        active_inspections: activeInspections,
        inactive_inspections: inactiveInspections,
        new_inspections_this_month: newInspectionsThisMonth,
      };

      const { data, pagination } = await paginate({
        model: prisma.cooler_inspections,
        filters,
        page: page_num,
        limit: limit_num,
        orderBy: { createdate: 'desc' },
        include: {
          coolers: {
            select: {
              id: true,
              code: true,
              brand: true,
              model: true,
              serial_number: true,
              capacity: true,
              asset_master_id: true,
              cooler_asset_master: {
                select: {
                  id: true,
                  name: true,
                  serial_number: true,
                },
              },
              coolers_customers: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                },
              },
            },
          },
          users: {
            select: {
              id: true,
              name: true,
              email: true,
              profile_image: true,
            },
          },
          visits: {
            select: {
              id: true,
              visit_date: true,
              visit_customers: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                },
              },
            },
          },
        },
      });

      res.json({
        success: true,
        message: 'Cooler inspections retrieved successfully',
        data: data.map((d: any) => serializeCoolerInspection(d)),
        meta: {
          requestDuration: Date.now(),
          timestamp: new Date().toISOString(),
          ...pagination,
        },
        stats,
      });
    } catch (error: any) {
      console.error('Get Cooler Inspections Error:', error);
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  },

  async getCoolerInspectionById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const inspection = await prisma.cooler_inspections.findUnique({
        where: { id: Number(id) },
        include: {
          coolers: {
            select: {
              id: true,
              code: true,
              brand: true,
              model: true,
              serial_number: true,
              capacity: true,
              asset_master_id: true,
              cooler_asset_master: {
                select: {
                  id: true,
                  name: true,
                  serial_number: true,
                },
              },
              coolers_customers: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                },
              },
            },
          },
          users: {
            select: {
              id: true,
              name: true,
              email: true,
              profile_image: true,
            },
          },
          visits: {
            select: {
              id: true,
              visit_date: true,
              visit_customers: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                },
              },
            },
          },
        },
      });

      if (!inspection) {
        return res.status(404).json({ message: 'Cooler inspection not found' });
      }

      res.json({
        message: 'Cooler inspection fetched successfully',
        data: serializeCoolerInspection(inspection),
      });
    } catch (error: any) {
      console.error('Get Cooler Inspection Error:', error);
      res.status(500).json({ message: error.message });
    }
  },

  async updateCoolerInspection(req: any, res: any) {
    try {
      const { id } = req.params;
      const existingInspection = await prisma.cooler_inspections.findUnique({
        where: { id: Number(id) },
      });

      if (!existingInspection) {
        return res.status(404).json({ message: 'Cooler inspection not found' });
      }

      let imageUrls: string[] = [];

      if (existingInspection.images) {
        try {
          imageUrls = JSON.parse(existingInspection.images);
        } catch (e) {
          imageUrls = [];
        }
      }

      if (req.files && Array.isArray(req.files) && req.files.length > 0) {
        for (const oldImageUrl of imageUrls) {
          try {
            await deleteFile(oldImageUrl);
          } catch (error) {
            console.error('Error deleting old image:', error);
          }
        }

        imageUrls = [];
        for (const file of req.files) {
          const fileName = `cooler-inspections/${Date.now()}-${file.originalname}`;
          const imageUrl = await uploadFile(
            file.buffer,
            fileName,
            file.mimetype
          );
          imageUrls.push(imageUrl);
        }
      }

      const data = req.body;
      const updateData: any = {
        updatedate: new Date(),
        updatedby:
          req.user?.id ||
          (data.updatedby ? parseInt(data.updatedby) : undefined),
        images:
          imageUrls.length > 0
            ? JSON.stringify(imageUrls)
            : existingInspection.images,
      };

      if (data.cooler_id) updateData.cooler_id = parseInt(data.cooler_id);
      if (data.visit_id) updateData.visit_id = parseInt(data.visit_id);
      if (data.inspected_by)
        updateData.inspected_by = parseInt(data.inspected_by);
      if (data.inspection_date)
        updateData.inspection_date = new Date(data.inspection_date);
      if (data.temperature)
        updateData.temperature = parseFloat(data.temperature);
      if (data.is_working) updateData.is_working = data.is_working;
      if (data.issues !== undefined) updateData.issues = data.issues || null;
      if (data.latitude) updateData.latitude = parseFloat(data.latitude);
      if (data.longitude) updateData.longitude = parseFloat(data.longitude);
      if (data.action_required)
        updateData.action_required = data.action_required;
      if (data.action_taken !== undefined)
        updateData.action_taken = data.action_taken || null;
      if (data.next_inspection_due)
        updateData.next_inspection_due = new Date(data.next_inspection_due);
      if (data.is_active) updateData.is_active = data.is_active;

      const inspection = await prisma.cooler_inspections.update({
        where: { id: Number(id) },
        data: updateData,
        include: {
          coolers: {
            select: {
              id: true,
              code: true,
              brand: true,
              model: true,
              serial_number: true,
              capacity: true,
              asset_master_id: true,
              cooler_asset_master: {
                select: {
                  id: true,
                  name: true,
                  serial_number: true,
                },
              },
              coolers_customers: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                },
              },
            },
          },
          users: {
            select: {
              id: true,
              name: true,
              email: true,
              profile_image: true,
            },
          },
          visits: {
            select: {
              id: true,
              visit_date: true,
              visit_customers: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                },
              },
            },
          },
        },
      });

      const updatedAssetMasterId =
        inspection.coolers?.cooler_asset_master?.id ||
        (inspection.coolers as any)?.asset_master_id;

      if (updatedAssetMasterId) {
        await syncInspectionAssetActivity({
          assetId: updatedAssetMasterId,
          coolerId: inspection.cooler_id,
          inspectionId: inspection.id,
          visitId: inspection.visit_id,
          isWorking: inspection.is_working,
          temperature: inspection.temperature ? Number(inspection.temperature) : null,
          issues: inspection.issues,
          actionTaken: inspection.action_taken,
          actionRequired: inspection.action_required,
          inspectionDate: inspection.inspection_date
            ? new Date(inspection.inspection_date)
            : new Date(),
          customerId:
            inspection.visits?.visit_customers?.id ||
            inspection.coolers?.coolers_customers?.id ||
            null,
          performedBy:
            inspection.inspected_by || (req as any).user?.id || 1,
          isUpdate: true,
        });
      }

      res.json({
        message: 'Cooler inspection updated successfully',
        data: serializeCoolerInspection(inspection),
      });
    } catch (error: any) {
      console.error('Update Cooler Inspection Error:', error);
      res.status(500).json({ message: error.message });
    }
  },

  async deleteCoolerInspection(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const existingInspection = await prisma.cooler_inspections.findUnique({
        where: { id: Number(id) },
      });

      if (!existingInspection) {
        return res.status(404).json({ message: 'Cooler inspection not found' });
      }

      if (existingInspection.images) {
        try {
          const imageUrls: string[] = JSON.parse(existingInspection.images);
          for (const imageUrl of imageUrls) {
            await deleteFile(imageUrl);
          }
        } catch (error) {
          console.error('Error deleting images:', error);
        }
      }

      await prisma.cooler_inspections.delete({ where: { id: Number(id) } });

      res.json({ message: 'Cooler inspection deleted successfully' });
    } catch (error: any) {
      console.error('Delete Cooler Inspection Error:', error);
      res.status(500).json({ message: error.message });
    }
  },

  async updateCoolerInspectionStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status, value } = req.body;

      if (!id || isNaN(Number(id))) {
        return res.status(400).json({ message: 'Invalid inspection ID' });
      }

      const allowedStatuses = ['is_working', 'action_required', 'is_active'];
      const allowedValues = ['Y', 'N'];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          message:
            'Invalid status field. Allowed values: is_working, action_required, is_active',
        });
      }

      if (!allowedValues.includes(value)) {
        return res.status(400).json({
          message: 'Invalid status value. Allowed values: Y, N',
        });
      }

      const inspection = await prisma.cooler_inspections.findUnique({
        where: { id: Number(id) },
      });

      if (!inspection) {
        return res.status(404).json({ message: 'Cooler inspection not found' });
      }

      const updatedInspection = await prisma.cooler_inspections.update({
        where: { id: Number(id) },
        data: {
          [status]: value,
          updatedate: new Date(),
          updatedby: req.user?.id,
        },
        include: {
          coolers: {
            select: {
              id: true,
              code: true,
              brand: true,
              model: true,
              serial_number: true,
              capacity: true,
              asset_master_id: true,
              cooler_asset_master: {
                select: {
                  id: true,
                  name: true,
                  serial_number: true,
                },
              },
              coolers_customers: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                },
              },
            },
          },
          users: {
            select: {
              id: true,
              name: true,
              email: true,
              profile_image: true,
            },
          },
          visits: {
            select: {
              id: true,
              visit_date: true,
              visit_customers: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                },
              },
            },
          },
        },
      });

      const readableStatusMap: { [key: string]: string } = {
        is_working: 'working status',
        action_required: 'action required status',
        is_active: 'active status',
      };
      const readableStatus = readableStatusMap[status] || status;

      res.json({
        message: `Cooler inspection ${readableStatus} updated successfully`,
        data: serializeCoolerInspection(updatedInspection),
      });
    } catch (error: any) {
      console.error('Update Cooler Inspection Status Error:', error);
      res.status(500).json({ message: error.message });
    }
  },

  async getCoolerInspectionStatusOptions(req: Request, res: Response) {
    try {
      const statusOptions = [
        {
          field: 'is_working',
          label: 'Working Status',
          options: [
            { value: 'Y', label: 'Working', color: 'success' },
            { value: 'N', label: 'Not Working', color: 'error' },
          ],
        },
        {
          field: 'action_required',
          label: 'Action Required',
          options: [
            { value: 'Y', label: 'Action Required', color: 'warning' },
            { value: 'N', label: 'No Action Required', color: 'success' },
          ],
        },
        {
          field: 'is_active',
          label: 'Active Status',
          options: [
            { value: 'Y', label: 'Active', color: 'success' },
            { value: 'N', label: 'Inactive', color: 'error' },
          ],
        },
      ];

      res.json({
        message: 'Cooler inspection status options retrieved successfully',
        data: statusOptions,
      });
    } catch (error: any) {
      console.error('Get Cooler Inspection Status Options Error:', error);
      res.status(500).json({ message: error.message });
    }
  },
};
