import { randomUUID } from 'crypto';
import { SystemRole } from './User';

export interface PastoralNoteProps {
  id?: string;
  memberName: string;
  category: string;
  encryptedSummary: string;
  date: Date;
  leaderId: string;
  createdAt?: Date;
}

export class PastoralNote {
  public readonly id: string;
  public readonly memberName: string;
  public readonly category: string;
  public readonly encryptedSummary: string;
  public readonly date: Date;
  public readonly leaderId: string;
  public readonly createdAt: Date;

  private constructor(props: PastoralNoteProps) {
    this.id = props.id ?? randomUUID();
    this.memberName = props.memberName;
    this.category = props.category;
    this.encryptedSummary = props.encryptedSummary;
    this.date = props.date;
    this.leaderId = props.leaderId;
    this.createdAt = props.createdAt ?? new Date();
  }

  public static create(props: Omit<PastoralNoteProps, 'id' | 'createdAt'>): PastoralNote {
    if (!props.memberName || props.memberName.trim().length === 0) {
      throw new Error('O nome do membro atendido é obrigatório.');
    }

    if (!props.category || props.category.trim().length === 0) {
      throw new Error('A categoria do atendimento é obrigatória.');
    }

    if (!props.encryptedSummary || props.encryptedSummary.trim().length === 0) {
      throw new Error('O resumo do atendimento é obrigatório.');
    }

    return new PastoralNote({
      ...props,
      memberName: props.memberName.trim(),
      category: props.category.trim(),
    });
  }

  public static restore(props: PastoralNoteProps): PastoralNote {
    return new PastoralNote(props);
  }

  // Regra de sigilo: somente o líder autor da anotação ou perfil MASTER podem ler o conteúdo
  public canBeViewedBy(requesterId: string, requesterRole: SystemRole): boolean {
    if (requesterRole === 'MASTER') {
      return true;
    }

    return this.leaderId === requesterId;
  }
}