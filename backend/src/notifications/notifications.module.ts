import { Controller, Get, Global, Injectable, Logger, Module, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { ParentLink } from '../parent/parent-link.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { Role } from '../common/roles.enum';

/** An in-app notification: what changed for this user and where to look. */
@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  userId: string;

  @Column({ default: 'info' })
  kind: string; // pack / partner / test / consultation / order / review / group

  @Column()
  title: string;

  @Column({ type: 'text', default: '' })
  body: string;

  @Column({ default: '' })
  link: string;

  @Column({ default: false })
  read: boolean;

  @CreateDateColumn()
  createdAt: Date;
}

type Note = { kind: string; title: string; body?: string; link?: string };

/**
 * Connects the features: when something happens in one part of the platform (a pack approved, a test corrected,
 * an order shipped…), the people concerned see it in their bell. Notifying never breaks the action itself.
 */
@Injectable()
export class NotificationsService {
  private readonly log = new Logger('Notifications');

  constructor(
    @InjectRepository(Notification) private repo: Repository<Notification>,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(ParentLink) private links: Repository<ParentLink>,
  ) {}

  async notify(userIds: string | (string | null | undefined)[], n: Note) {
    try {
      const ids = [...new Set((Array.isArray(userIds) ? userIds : [userIds]).filter(Boolean) as string[])];
      if (!ids.length) return;
      await this.repo.save(ids.map((userId) => this.repo.create({ userId, kind: n.kind, title: n.title.slice(0, 200), body: (n.body || '').slice(0, 500), link: n.link || '' })));
    } catch (e: any) {
      this.log.warn(`notify failed: ${e?.message || e}`);
    }
  }

  async notifyAdmins(n: Note) {
    const admins = await this.users.find({ where: { role: Role.ADMIN, active: true }, select: ['id'] });
    return this.notify(admins.map((a) => a.id), n);
  }

  /** A student and the parents linked to them; parents get a link to the child's report. */
  async notifyStudentAndParents(studentId: string, n: Note & { parentLink?: string }) {
    await this.notify(studentId, n);
    const parents = await this.links.find({ where: { studentId } });
    if (parents.length) await this.notify(parents.map((p) => p.parentId), { ...n, link: n.parentLink || `/parent/children/${studentId}` });
  }

  async mine(userId: string) {
    const items = await this.repo.find({ where: { userId }, order: { createdAt: 'DESC' }, take: 30 });
    const unread = await this.repo.count({ where: { userId, read: false } });
    return { unread, items };
  }

  async markRead(userId: string, id: string) {
    await this.repo.update({ id, userId }, { read: true });
    return { ok: true };
  }

  async markAllRead(userId: string) {
    await this.repo.update({ userId, read: false }, { read: true });
    return { ok: true };
  }

}

@UseGuards(JwtAuthGuard)
@Controller('notifications')
class NotificationsController {
  constructor(private s: NotificationsService) {}

  @Get()
  mine(@CurrentUser() user: AuthUser) {
    return this.s.mine(user.id);
  }

  @Post('read-all')
  readAll(@CurrentUser() user: AuthUser) {
    return this.s.markAllRead(user.id);
  }

  @Post(':id/read')
  read(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.s.markRead(user.id, id);
  }
}

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Notification, User, ParentLink])],
  providers: [NotificationsService],
  controllers: [NotificationsController],
  exports: [NotificationsService],
})
export class NotificationsModule {}
