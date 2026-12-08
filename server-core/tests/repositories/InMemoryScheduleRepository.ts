import { IScheduleRepository } from '../../src/domain/repositories/IScheduleRepository';
import { ScheduleEvent } from '../../src/domain/entities/ScheduleEvent';

export class InMemoryScheduleRepository implements IScheduleRepository {
  public events: ScheduleEvent[] = [];

  async findById(id: string): Promise<ScheduleEvent | null> {
    return this.events.find((e) => e.id === id) || null;
  }

  async findApprovedOverlapping(startDate: Date, endDate: Date): Promise<ScheduleEvent[]> {
    return this.events.filter(
      (event) =>
        event.status === 'APPROVED' &&
        startDate < event.endDate &&
        endDate > event.startDate
    );
  }

  async save(event: ScheduleEvent): Promise<void> {
    const index = this.events.findIndex((e) => e.id === event.id);
    if (index >= 0) {
      this.events[index] = event;
    } else {
      this.events.push(event);
    }
  }
}