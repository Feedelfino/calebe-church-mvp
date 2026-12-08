import { PastoralNote } from '../../../domain/entities/PastoralNote';
import { IPastoralRepository } from '../../../domain/repositories/IPastoralRepository';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { SystemRole } from '../../../domain/entities/User';
import { ISymmetricEncryptor } from '../../gateways/ISymmetricEncryptor';

export interface CreatePastoralRecordInput {
  leaderId: string;
  memberName: string;
  category: string;
  summary: string;
  date: Date;
}

const ALLOWED_PASTORAL_ROLES: SystemRole[] = ['MASTER', 'ADMIN'];

export class CreatePastoralRecordUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly pastoralRepository: IPastoralRepository,
    private readonly encryptor: ISymmetricEncryptor
  ) {}

  async execute(input: CreatePastoralRecordInput): Promise<PastoralNote> {
    const leader = await this.userRepository.findById(input.leaderId);

    if (!leader || leader.status !== 'ACTIVE') {
      throw new Error('Líder não encontrado ou inativo.');
    }

    if (!ALLOWED_PASTORAL_ROLES.includes(leader.role)) {
      throw new Error('Acesso negado: cargo sem permissão para registros pastorais.');
    }

    if (!input.summary || input.summary.trim().length === 0) {
      throw new Error('O resumo do atendimento é obrigatório.');
    }

    // Criptografa o resumo antes mesmo de instanciar a entidade e persistir
    const encryptedSummary = this.encryptor.encrypt(input.summary.trim());

    const note = PastoralNote.create({
      memberName: input.memberName,
      category: input.category,
      encryptedSummary,
      date: input.date,
      leaderId: input.leaderId,
    });

    await this.pastoralRepository.save(note);

    return note;
  }
}