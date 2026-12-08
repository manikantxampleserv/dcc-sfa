import cron from 'node-cron';
import prisma from '../../configs/prisma.client';
import logger from '../../configs/logger';

export class AttendanceCronService {
  static startAutoPunchOut() {
    cron.schedule('0 0 * * *', async () => {
      logger.info(
        `Running auto punch-out check... Time: ${new Date().toISOString()}`
      );
      try {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        yesterday.setHours(0, 0, 0, 0);

        const endOfYesterday = new Date(yesterday);
        endOfYesterday.setHours(23, 59, 59, 999);

        const activeAttendances = await prisma.attendance.findMany({
          where: {
            punch_out_time: null,
            attendance_date: {
              gte: yesterday,
              lte: endOfYesterday,
            },
            status: 'punch_in',
            is_active: 'Y',
          },
          include: {
            attendance_user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        });

        for (const attendance of activeAttendances) {
          const punchInTime = new Date(attendance.punch_in_time);
          const autoPunchOutTime = new Date(attendance.attendance_date);
          autoPunchOutTime.setHours(23, 59, 59, 999);

          const totalHours =
            Math.round(
              ((autoPunchOutTime.getTime() - punchInTime.getTime()) /
                (1000 * 60 * 60)) *
                100
            ) / 100;

          const oldData = {
            punch_out_time: attendance.punch_out_time,
            total_hours: attendance.total_hours,
            status: attendance.status,
            remarks: attendance.remarks,
          };

          const newData = {
            punch_out_time: autoPunchOutTime,
            total_hours: totalHours,
            status: 'punch_out',
            remarks: attendance.remarks
              ? `${attendance.remarks} | Auto punched-out at midnight`
              : `Auto punched-out at midnight. Punch-in: ${punchInTime.toISOString()}`,
          };

          await prisma.attendance.update({
            where: { id: attendance.id },
            data: {
              punch_out_time: autoPunchOutTime,
              total_hours: totalHours,
              status: 'punch_out',
              remarks: newData.remarks,
              updatedby: attendance.user_id,
              updatedate: new Date(),
            },
          });

          try {
            await prisma.attendance_history.create({
              data: {
                attendance_id: attendance.id,
                action_type: 'punch_out',
                action_time: new Date(),
                latitude: attendance.punch_in_latitude,
                longitude: attendance.punch_in_longitude,
                address: attendance.punch_in_address,
                device_info: null,
                photo_url: null,
                old_data: JSON.stringify(oldData),
                new_data: JSON.stringify(newData),
                ip_address: null,
                user_agent: 'System Auto Punch-Out',
                app_version: null,
                battery_level: null,
                network_type: null,
                remarks: 'Automatically punched out at midnight',
                is_active: 'Y',
                createdate: new Date(),
                createdby: 0,
                updatedby: null,
                updatedate: null,
                log_inst: null,
              },
            });
          } catch (historyError) {
            logger.error(`History creation error: ${historyError}`);
          }
        }
      } catch (error) {
        logger.error(`Auto punch-out error: ${error}`);
      }
    });
  }

  static startMidnightStatusReset() {
    cron.schedule('0 0 * * *', async () => {
      logger.info(
        `Running midnight status reset to not_punch... Time: ${new Date().toISOString()}`
      );
      try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const result = await prisma.attendance.updateMany({
          where: {
            is_active: 'Y',
            attendance_date: {
              lt: today,
            },
            status: {
              not: 'punch_out',
            },
          },
          data: {
            status: 'not_punch',
            updatedate: new Date(),
          },
        });

        logger.info(
          `Status reset completed. Updated ${result.count} attendance records.`
        );
      } catch (error) {
        logger.error(`Midnight status reset error: ${error}`);
      }
    });
  }

  static async performRequestLogsCleanup() {
    logger.info(
      `Running request_logs cleanup... Time: ${new Date().toISOString()}`
    );
    try {
      const oneDayAgo = new Date();
      oneDayAgo.setDate(oneDayAgo.getDate() - 1);

      const result = await prisma.request_logs.deleteMany({
        where: {
          createdate: {
            lt: oneDayAgo,
          },
        },
      });

      logger.info(
        `Request logs cleanup completed. Deleted ${result.count} records.`
      );
    } catch (error) {
      logger.error(`Request logs cleanup error: ${error}`);
    }
  }

  static async performErrorLogsCleanup() {
    logger.info(
      `Running error_logs cleanup... Time: ${new Date().toISOString()}`
    );
    try {
      const oneDayAgo = new Date();
      oneDayAgo.setDate(oneDayAgo.getDate() - 1);

      const result = await prisma.error_logs.deleteMany({
        where: {
          createdate: {
            lt: oneDayAgo,
          },
        },
      });

      logger.info(
        `Error logs cleanup completed. Deleted ${result.count} records.`
      );
    } catch (error) {
      logger.error(`Error logs cleanup error: ${error}`);
    }
  }

  static async performMobileErrorLogsCleanup() {
    logger.info(
      `Running mobile_error_logs cleanup... Time: ${new Date().toISOString()}`
    );
    try {
      const oneDayAgo = new Date();
      oneDayAgo.setDate(oneDayAgo.getDate() - 1);

      const model = (prisma as any).mobile_error_logs;
      if (!model) {
        logger.warn(
          'Prisma mobile_error_logs model not found, skipping cleanup.'
        );
        return;
      }

      const result = await model.deleteMany({
        where: {
          createdate: {
            lt: oneDayAgo,
          },
        },
      });

      logger.info(
        `Mobile error logs cleanup completed. Deleted ${result.count} records.`
      );
    } catch (error) {
      logger.error(`Mobile error logs cleanup error: ${error}`);
    }
  }

  static async performLoginHistoryCleanup() {
    logger.info(
      `Running login_history cleanup... Time: ${new Date().toISOString()}`
    );
    try {
      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

      const result = await prisma.login_history.deleteMany({
        where: {
          OR: [
            { login_time: { lt: twoDaysAgo } },
            {
              login_time: null,
              createdate: { lt: twoDaysAgo },
            },
          ],
        },
      });

      logger.info(
        `Login history cleanup completed. Deleted ${result.count} records.`
      );
    } catch (error) {
      logger.error(`Login history cleanup error: ${error}`);
    }
  }

  static startRequestLogsCleanup() {
    AttendanceCronService.performRequestLogsCleanup().catch(error => {
      logger.error(`Initial request_logs cleanup error: ${error}`);
    });
    AttendanceCronService.performErrorLogsCleanup().catch(error => {
      logger.error(`Initial error_logs cleanup error: ${error}`);
    });
    AttendanceCronService.performMobileErrorLogsCleanup().catch(error => {
      logger.error(`Initial mobile_error_logs cleanup error: ${error}`);
    });
    AttendanceCronService.performLoginHistoryCleanup().catch(error => {
      logger.error(`Initial login_history cleanup error: ${error}`);
    });

    cron.schedule('0 * * * *', async () => {
      await AttendanceCronService.performRequestLogsCleanup();
      await AttendanceCronService.performErrorLogsCleanup();
      await AttendanceCronService.performMobileErrorLogsCleanup();
      await AttendanceCronService.performLoginHistoryCleanup();
    });
  }

  static stopAllCronJobs() {
    cron.getTasks().forEach(task => task.stop());
  }
}
