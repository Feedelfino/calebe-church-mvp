import { prisma } from '../prisma/prismaClient';
import { IScheduleRepository } from '../../../domain/repositories/IScheduleRepository';
import { ScheduleEvent, ScheduleStatus } from '../../../domain/entities/ScheduleEvent';

export class PrismaScheduleRepository implements IScheduleRepository {
  private toDomain(raw: {
    id: string;
    title: string;
    description: string | null;
    startDate: Date;
    endDate: Date;
    department: string;
    status: string;
    requesterId: string;
    approverId: string | null;
  }): ScheduleEvent {
    return ScheduleEvent.restore({
      id: raw.id,
      title: raw.title,
      description: raw.description ?? undefined,
      startDate: raw.startDate,
      endDate: raw.endDate,
      department: raw.department,
      status: raw.status as ScheduleStatus,
      requesterId: raw.requesterId,
      approverId: raw.approverId,
    });
  }

  async findById(id: string): Promise<ScheduleEvent | null> {
    const raw = await prisma.scheduleEvent.findUnique({ where: { id } });
    return raw ? this.toDomain(raw) : null;
  }

  // Busca eventos APPROVED cujo intervalo colida com [startDate, endDate]
  async findApprovedOverlapping(startDate: Date, endDate: Date): Promise<ScheduleEvent[]> {
    const rows = await prisma.scheduleEvent.findMany({
      where: {
        status: 'APPROVED',
        startDate: { lt: endDate },
        endDate: { gt: startDate },
      },
    });

    return rows.map((row) => this.toDomain(row));
  }

  async save(event: ScheduleEvent): Promise<void> {
    const data = {
      title: event.title,
      description: event.description ?? null,
      startDate: event.startDate,
      endDate: event.endDate,
      department: event.department,
      status: event.status,
      requesterId: event.requesterId,
      approverId: event.approverId,
    };

    await prisma.scheduleEvent.upsert({
      where: { id: event.id },
      update: data,
      create: { id: event.id, ...data },
    });
  }
}