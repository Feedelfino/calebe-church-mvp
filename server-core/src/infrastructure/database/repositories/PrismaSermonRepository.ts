import { Prisma } from '@prisma/client';
import { prisma } from '../prisma/prismaClient';
import { ISermonRepository } from '../../../domain/repositories/ISermonRepository';
import { Sermon, SermonSection } from '../../../domain/entities/Sermon';

export class PrismaSermonRepository implements ISermonRepository {
  async save(sermon: Sermon): Promise<void> {
    await prisma.sermon.create({
      data: {
        id: sermon.id,
        eventHeader: sermon.eventHeader,
        title: sermon.title,
        contentJson: sermon.sections as unknown as Prisma.InputJsonValue,
        authorId: sermon.authorId,
        createdAt: sermon.createdAt,
      },
    });
  }

  async findByAuthor(authorId: string): Promise<Sermon[]> {
    const rows = await prisma.sermon.findMany({
      where: { authorId },
      include: {
        author: {
          select: { internalCode: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) =>
      Sermon.restore({
        id: row.id,
        eventHeader: row.eventHeader,
        title: row.title,
        sections: row.contentJson as unknown as SermonSection[],
        authorId: row.authorId,
        authorInternalCode: row.author.internalCode ?? 'SEM-CODIGO',
        createdAt: row.createdAt,
      })
    );
  }
}