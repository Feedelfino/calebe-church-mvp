import { randomUUID } from 'crypto';

export type ScheduleStatus = 'REQUESTED' | 'APPROVED' | 'REJECTED';

export interface ScheduleEventProps {
  id?: string;
  title: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  department: string;
  status?: ScheduleStatus;
  requesterId: string;
  approverId?: string | null;
}

export class ScheduleEvent {
  public readonly id: string;
  public readonly title: string;
  public readonly description?: string;
  public readonly startDate: Date;
  public readonly endDate: Date;
  public readonly department: string;
  private _status: ScheduleStatus;
  public readonly requesterId: string;
  private _approverId: string | null;

  private constructor(props: ScheduleEventProps) {
    this.id = props.id ?? randomUUID();
    this.title = props.title;
    this.description = props.description;
    this.startDate = props.startDate;
    this.endDate = props.endDate;
    this.department = props.department;
    this._status = props.status ?? 'REQUESTED';
    this.requesterId = props.requesterId;
    this._approverId = props.approverId ?? null;
  }

  public get status(): ScheduleStatus {
    return this._status;
  }

  public get approverId(): string | null {
    return this._approverId;
  }

  // Cria uma nova solicitação garantindo datas válidas e status inicial REQUESTED
  public static request(
    props: Omit<ScheduleEventProps, 'id' | 'status' | 'approverId'>
  ): ScheduleEvent {
    if (!props.title || props.title.trim().length === 0) {
      throw new Error('O título do evento é obrigatório.');
    }
    if (!props.department || props.department.trim().length === 0) {
      throw new Error('O departamento solicitante é obrigatório.');
    }
    if (props.endDate <= props.startDate) {
      throw new Error('A data de término deve ser posterior à data de início.');
    }

    return new ScheduleEvent({
      ...props,
      status: 'REQUESTED',
      approverId: null,
    });
  }

  // Reconstrói um evento já salvo no banco de dados ou nos testes
  public static restore(props: ScheduleEventProps): ScheduleEvent {
    return new ScheduleEvent(props);
  }

  // Usaremos na próxima feature (ApproveScheduleUseCase)
  public approve(approverId: string): void {
    if (this._status !== 'REQUESTED') {
      throw new Error('Apenas solicitações pendentes podem ser aprovadas.');
    }
    this._status = 'APPROVED';
    this._approverId = approverId;
  }

  public reject(approverId: string): void {
    if (this._status !== 'REQUESTED') {
      throw new Error('Apenas solicitações pendentes podem ser rejeitadas.');
    }
    this._status = 'REJECTED';
    this._approverId = approverId;
  }
}