import { ScheduleEvent } from '../entities/ScheduleEvent';

export interface IScheduleRepository {
  findById(id: string): Promise<ScheduleEvent | null>;
  findApprovedOverlapping(startDate: Date, endDate: Date): Promise<ScheduleEvent[]>;
  save(event: ScheduleEvent): Promise<void>;
}