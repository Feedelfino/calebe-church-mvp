import { prisma } from '../prisma/prismaClient';
import { IPastoralRepository } from '../../../domain/repositories/IPastoralRepository';
import { PastoralNote } from '../../../domain/entities/PastoralNote';

export class PrismaPastoralRepository implements IPastoralRepository {
  async save(note: PastoralNote): Promise<void> {
    await prisma.pastoralNote.create({
      data: {
        id: note.id,
        memberName: note.memberName,
        category: note.category,
        summary: note.encryptedSummary, // Gravado já cifrado em AES-256-GCM
        date: note.date,
        leaderId: note.leaderId,
        createdAt: note.createdAt,
      },
    });
  }

  async findAll(): Promise<PastoralNote[]> {
    const rows = await prisma.pastoralNote.findMany({
      orderBy: { date: 'desc' },
    });

    return rows.map((row) =>
      PastoralNote.restore({
        id: row.id,
        memberName: row.memberName,
        category: row.category,
        encryptedSummary: row.summary,
        date: row.date,
        leaderId: row.leaderId,
        createdAt: row.createdAt,
      })
    );
  }
}