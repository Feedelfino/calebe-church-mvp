import { IPastoralRepository } from '../../../domain/repositories/IPastoralRepository';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { SystemRole } from '../../../domain/entities/User';
import { ISymmetricEncryptor } from '../../gateways/ISymmetricEncryptor';

export interface ListPastoralRecordsInput {
  requesterId: string;
}

export interface PastoralRecordOutput {
  id: string;
  memberName: string;
  category: string;
  summary: string;
  date: Date;
  leaderId: string;
  createdAt: Date;
}

const ALLOWED_PASTORAL_ROLES: SystemRole[] = ['MASTER', 'ADMIN'];

export class ListPastoralRecordsUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly pastoralRepository: IPastoralRepository,
    private readonly encryptor: ISymmetricEncryptor
  ) {}

  async execute(input: ListPastoralRecordsInput): Promise<PastoralRecordOutput[]> {
    const requester = await this.userRepository.findById(input.requesterId);

    if (!requester || requester.status !== 'ACTIVE') {
      throw new Error('Usuário solicitante não encontrado ou inativo.');
    }

    if (!ALLOWED_PASTORAL_ROLES.includes(requester.role)) {
      throw new Error('Acesso negado: cargo sem permissão para consultar registros pastorais.');
    }

    const allNotes = await this.pastoralRepository.findAll();

    // Filtra apenas notas autorizadas pela regra de domínio e descriptografa em memória
    return allNotes
      .filter((note) => note.canBeViewedBy(requester.id!, requester.role))
      .map((note) => ({
        id: note.id,
        memberName: note.memberName,
        category: note.category,
        summary: this.encryptor.decrypt(note.encryptedSummary),
        date: note.date,
        leaderId: note.leaderId,
        createdAt: note.createdAt,
      }));
  }
}