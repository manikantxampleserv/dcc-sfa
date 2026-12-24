import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { paginate } from '../../utils/paginate';
import prisma from '../../configs/prisma.client';
import { isAdminRole } from '../../configs/permissions.config';

interface DepotSerialized {
  id: number;
  parent_id: number;
  name: string;
  code: string;
  sap_code?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zipcode?: string | null;
  phone_number?: string | null;
  email?: string | null;
  manager_id?: number | null;
  supervisor_id?: number | null;
  coordinator_id?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  is_active: string;
  created_by: number;
  createdate?: Date | null;
  updatedate?: Date | null;
  updatedby?: number | null;
  region_id?: number | null;
  city_id?: number | null;
  district_id?: number | null;
  depots_region?: { id: number; name: string; code?: string } | null;
  depots_city?: { id: number; name: string; code?: string } | null;
  depots_district?: { id: number; name: string; code?: string } | null;
  depot_companies?: {
    id: number;
    name: string;
    code: string;
  } | null;
  user_depot?: {
    id: Number;
    email: String;
    name: String;
  };
  depots_manager?: { id: number; name: string; email: string } | null;
  depots_supervisior?: { id: number; name: string; email: string } | null;
  depots_coodrinator?: { id: number; name: string; email: string } | null;
  default_outlet_id?: number | null;
  default_outlet?: { id: number; name: string; code: string } | null;
}

const generatedDepotCode = async (name: string) => {
  const prefix = name.slice(0, 3).toUpperCase();

  const lastDepots = await prisma.depots.findFirst({
    orderBy: { id: 'desc' },
    select: { code: true },
  });

  let newNumber = 1;
  if (lastDepots && lastDepots.code) {
    const match = lastDepots.code.match(/(\d+)$/);
    if (match) {
      newNumber = parseInt(match[1], 10) + 1;
    }
  }

  const code = `${prefix}${newNumber.toString().padStart(3, '0')}`;
  return code;
};

const serializeDepot = (
  depot: any,
  includeCompany = false
): DepotSerialized => ({
  id: depot.id,
  parent_id: Number(depot.parent_id),
  name: depot.name,
  code: depot.code,
  sap_code: depot.sap_code,
  address: depot.address,
  city: depot.city,
  state: depot.state,
  region_id: depot.region_id,
  city_id: depot.city_id,
  district_id: depot.district_id,
  zipcode: depot.zipcode,
  phone_number: depot.phone_number,
  email: depot.email,
  manager_id: depot.manager_id,
  supervisor_id: depot.supervisor_id,
  coordinator_id: depot.coordinator_id,
  latitude: depot.latitude ? Number(depot.latitude) : null,
  longitude: depot.longitude ? Number(depot.longitude) : null,
  is_active: depot.is_active,
  created_by: depot.createdby,
  createdate: depot.createdate,
  updatedate: depot.updatedate,
  updatedby: depot.updatedby,
  depot_companies:
    includeCompany && depot.depot_companies
      ? {
          id: depot.depot_companies.id,
          name: depot.depot_companies.name,
          code: depot.depot_companies.code,
        }
      : null,
  user_depot: depot.user_depot
    ? depot.user_depot.map((u: any) => ({
        id: u.id,
        email: u.email,
        name: u.name,
      }))
    : [],
  depots_manager: depot.depots_manager
    ? {
        id: depot.depots_manager.id,
        name: depot.depots_manager.name,
        email: depot.depots_manager.email,
      }
    : null,
  depots_supervisior: depot.depots_supervisior
    ? {
        id: depot.depots_supervisior.id,
        name: depot.depots_supervisior.name,
        email: depot.depots_supervisior.email,
      }
    : null,
  depots_coodrinator: depot.depots_coodrinator
    ? {
        id: depot.depots_coodrinator.id,
        name: depot.depots_coodrinator.name,
        email: depot.depots_coodrinator.email,
      }
    : null,
  depots_region: depot.depots_region
    ? {
        id: depot.depots_region.id,
        name: depot.depots_region.name,
        code: depot.depots_region.code,
      }
    : null,
  depots_city: depot.depots_city
    ? {
        id: depot.depots_city.id,
        name: depot.depots_city.name,
        code: depot.depots_city.code,
      }
    : null,
  depots_district: depot.depots_district
    ? {
        id: depot.depots_district.id,
        name: depot.depots_district.name,
        code: depot.depots_district.code,
      }
    : null,
  default_outlet_id: depot.default_outlet_id,
  default_outlet: depot.default_outlet
    ? {
        id: depot.default_outlet.id,
        name: depot.default_outlet.name,
        code: depot.default_outlet.code,
      }
    : null,
});

export const depotsController = {
  async createDepots(req: Request, res: Response) {
    try {
      const data = req.body;
      if (!data.name) {
        return res.status(400).json({ message: 'Depot name is required' });
      }

      const newCode = await generatedDepotCode(data.name);

      let sapCode =
        data.sap_code && data.sap_code.trim() !== ''
          ? data.sap_code.trim()
          : null;
      if (sapCode) {
        const existingSapCode = await prisma.depots.findFirst({
          where: { sap_code: sapCode },
        });
        if (existingSapCode) {
          return res
            .status(409)
            .json({ message: 'Depot with this sap_code already exists' });
        }
      }

      const depot = await prisma.depots.create({
        data: {
          ...data,
          sap_code: sapCode,
          code: data.code || newCode,
          default_outlet_id: data.default_outlet_id
            ? Number(data.default_outlet_id)
            : null,
          createdby: data.createdby ? Number(data.createdby) : 1,
          log_inst: data.log_inst || 1,
          createdate: new Date(),
        },
        include: {
          depot_companies: true,
          user_depots_depot_id: {
            include: {
              users_depots_users: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
          depots_manager: true,
          depots_supervisior: true,
          depots_coodrinator: true,
          depots_region: true,
          depots_city: true,
          depots_district: true,
          default_outlet: true,
        },
      });

      res.status(201).json({
        message: 'Depot created successfully',
        data: serializeDepot(depot, true),
      });
    } catch (error: any) {
      console.error('Create Depot Error:', error);
      res.status(500).json({ message: error.message });
    }
  },

  async getDepots(req: Request, res: Response) {
    try {
      const {
        page = '1',
        limit = '10',
        search = '',
        isActive,
        parent_id,
        depot_id,
        user_id,
      } = req.query;
      const page_num = parseInt(page as string, 10);
      const limit_num = parseInt(limit as string, 10);
      const searchLower = (search as string).toLowerCase();

      const userReq = (req as any).user;
      let isScopeRestricted = false;
      let userDepotIds: number[] = [];

      if (userReq && !isAdminRole(userReq.role)) {
        isScopeRestricted = true;
        const userDepots = await prisma.user_depots.findMany({
          where: { user_id: userReq.id, is_active: 'Y' },
          select: { depot_id: true },
        });
        userDepotIds = userDepots
          .map((ud: any) => ud.depot_id)
          .filter((id: any) => id !== null) as number[];

        if (userReq.depot_id && !userDepotIds.includes(userReq.depot_id)) {
          userDepotIds.push(userReq.depot_id);
        }
      }

      const filters: any = {
        ...(isActive && { is_active: isActive as string }),
        name: { not: { startsWith: 'Van -' } },
        ...(search && {
          OR: [
            { name: { contains: searchLower } },
            { code: { contains: searchLower } },
            { email: { contains: searchLower } },
            { city: { contains: searchLower } },
          ],
        }),
        ...(parent_id && { parent_id: Number(parent_id) }),
        ...(user_id && {
          user_depots_depot_id: {
            some: {
              user_id: Number(user_id),
              is_active: 'Y',
            },
          },
        }),
      };

      if (isScopeRestricted) {
        if (userDepotIds.length > 0) {
          if (depot_id) {
            const parsedDepotId = Number(depot_id);
            if (userDepotIds.includes(parsedDepotId)) {
              filters.id = parsedDepotId;
            } else {
              filters.id = -1;
            }
          } else {
            filters.id = { in: userDepotIds };
          }
        } else {
          filters.id = -1;
        }
      } else if (depot_id) {
        filters.id = Number(depot_id);
      }

      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

      const statsWhereClauses: Prisma.Sql[] = [
        Prisma.sql`name NOT LIKE 'Van -%'`,
      ];
      if (isScopeRestricted) {
        if (userDepotIds.length > 0) {
          statsWhereClauses.push(
            Prisma.sql`id IN (${Prisma.join(userDepotIds)})`
          );
        } else {
          statsWhereClauses.push(Prisma.sql`1 = 0`);
        }
      }

      const [statsRows, { data, pagination }] = await Promise.all([
        prisma.$queryRaw<
          Array<{
            total_depots: number | bigint;
            active_depots: number | bigint | null;
            inactive_depots: number | bigint | null;
            new_depots: number | bigint | null;
          }>
        >(Prisma.sql`
          SELECT
            COUNT(*) AS total_depots,
            SUM(CASE WHEN is_active = 'Y' THEN 1 ELSE 0 END) AS active_depots,
            SUM(CASE WHEN is_active = 'N' THEN 1 ELSE 0 END) AS inactive_depots,
            SUM(CASE WHEN createdate >= ${startOfMonth} AND createdate < ${endOfMonth} THEN 1 ELSE 0 END) AS new_depots
          FROM depots
          WHERE ${Prisma.join(statsWhereClauses, ' AND ')}
        `),
        paginate({
          model: prisma.depots,
          filters,
          page: page_num,
          limit: limit_num,
          orderBy: { createdate: 'desc' },
          select: {
            id: true,
            parent_id: true,
            name: true,
            code: true,
            sap_code: true,
            address: true,
            city: true,
            state: true,
            region_id: true,
            city_id: true,
            district_id: true,
            zipcode: true,
            phone_number: true,
            email: true,
            manager_id: true,
            supervisor_id: true,
            coordinator_id: true,
            latitude: true,
            longitude: true,
            is_active: true,
            createdby: true,
            createdate: true,
            updatedate: true,
            updatedby: true,
            default_outlet_id: true,
            depot_companies: { select: { id: true, name: true, code: true } },
            depots_manager: { select: { id: true, name: true, email: true } },
            depots_supervisior: {
              select: { id: true, name: true, email: true },
            },
            depots_coodrinator: {
              select: { id: true, name: true, email: true },
            },
            depots_region: { select: { id: true, name: true, code: true } },
            depots_city: { select: { id: true, name: true, code: true } },
            depots_district: { select: { id: true, name: true, code: true } },
            default_outlet: { select: { id: true, name: true, code: true } },
          },
        }),
      ]);

      const statsRow = statsRows[0];
      const stats = {
        total_depots: Number(statsRow?.total_depots ?? 0),
        active_depots: Number(statsRow?.active_depots ?? 0),
        inactive_depots: Number(statsRow?.inactive_depots ?? 0),
        new_depots: Number(statsRow?.new_depots ?? 0),
      };

      res.json({
        success: true,
        message: 'Depots retrieved successfully',
        data: data.map((d: any) => serializeDepot(d, true)),
        meta: {
          requestDuration: Date.now(),
          timestamp: new Date().toISOString(),
          ...pagination,
        },
        stats,
      });
    } catch (error: any) {
      console.error('Get Depots Error:', error);
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  },

  async getDepotsById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const depot = await prisma.depots.findUnique({
        where: { id: Number(id) },
        include: {
          depot_companies: true,
          user_depots_depot_id: {
            include: {
              users_depots_users: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
          depots_manager: true,
          depots_supervisior: true,
          depots_coodrinator: true,
          depots_region: true,
          depots_city: true,
          depots_district: true,
          default_outlet: true,
        },
      });

      if (!depot) {
        return res.status(404).json({ message: 'Depot not found' });
      }

      res.json({
        message: 'Depot fetched successfully',
        data: serializeDepot(depot, true),
      });
    } catch (error: any) {
      console.error('Get Depot Error:', error);
      res.status(500).json({ message: error.message });
    }
  },

  async updateDepots(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const existingDepot = await prisma.depots.findUnique({
        where: { id: Number(id) },
      });

      if (!existingDepot) {
        return res.status(404).json({ message: 'Depot not found' });
      }

      let sapCode =
        req.body.sap_code && req.body.sap_code.trim() !== ''
          ? req.body.sap_code.trim()
          : null;
      if (sapCode && sapCode !== existingDepot.sap_code) {
        const existingSapCode = await prisma.depots.findFirst({
          where: {
            sap_code: sapCode,
            id: { not: Number(id) },
          },
        });
        if (existingSapCode) {
          return res
            .status(409)
            .json({ message: 'Depot with this sap_code already exists' });
        }
      }

      const data = {
        ...req.body,
        sap_code: sapCode,
        default_outlet_id: req.body.default_outlet_id
          ? Number(req.body.default_outlet_id)
          : null,
        updatedate: new Date(),
      };

      const depot = await prisma.depots.update({
        where: { id: Number(id) },
        data,
        include: {
          depot_companies: true,
          user_depots_depot_id: {
            include: {
              users_depots_users: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
          depots_manager: true,
          depots_supervisior: true,
          depots_coodrinator: true,
          depots_region: true,
          depots_city: true,
          depots_district: true,
          default_outlet: true,
        },
      });

      res.json({
        message: 'Depot updated successfully',
        data: serializeDepot(depot, true),
      });
    } catch (error: any) {
      console.error('Update Depot Error:', error);
      res.status(500).json({ message: error.message });
    }
  },

  async deleteDepots(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const existingDepot = await prisma.depots.findUnique({
        where: { id: Number(id) },
      });

      if (!existingDepot) {
        return res.status(404).json({ message: 'Depot not found' });
      }

      // Check for dependent zones
      const dependentZones = await prisma.zones.findMany({
        where: { depot_id: Number(id) },
      });

      if (dependentZones.length > 0) {
        // Option 1: Update zones to remove depot reference
        await prisma.zones.updateMany({
          where: { depot_id: Number(id) },
          data: { depot_id: null },
        });

        // Option 2: If you want to prevent deletion when zones exist, uncomment below:
        // return res.status(400).json({
        //   message: `Cannot delete depot. It is referenced by ${dependentZones.length} zone(s). Please reassign or delete the zones first.`,
        // });
      }

      await prisma.depots.delete({ where: { id: Number(id) } });

      res.json({
        message: 'Depot deleted successfully',
        warning:
          dependentZones.length > 0
            ? `${dependentZones.length} zone(s) were updated to remove depot reference`
            : undefined,
      });
    } catch (error: any) {
      if (
        error.code === 'P2003' ||
        error.message.includes('Foreign key constraint violated')
      ) {
        return res.status(400).json({
          message:
            'Cannot delete depot. It is referenced by other records. Please update or delete those records first.',
        });
      }

      res.status(500).json({ message: error.message });
    }
  },
};
