import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import { Role } from '../common/roles.enum';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private repo: Repository<User>,
  ) {}

  findById(id: string) {
    return this.repo.findOne({ where: { id } });
  }

  findByEmail(email: string) {
    return this.repo
      .createQueryBuilder('u')
      .addSelect('u.password')
      .where('u.email = :email', { email })
      .getOne();
  }

  // Login by email OR username (children log in with a simple username).
  findByLogin(login: string) {
    const v = (login || '').trim();
    return this.repo
      .createQueryBuilder('u')
      .addSelect('u.password')
      .where('LOWER(u.email) = LOWER(:v) OR LOWER(u.username) = LOWER(:v)', { v })
      .getOne();
  }

  findByUsername(username: string) {
    return this.repo.findOne({ where: { username } });
  }

  findByLinkCode(code: string) {
    return this.repo.findOne({ where: { linkCode: code } });
  }

  create(data: Partial<User>) {
    return this.repo.save(this.repo.create(data));
  }

  async addPoints(id: string, pts: number) {
    const u = await this.repo.findOne({ where: { id } });
    if (!u) throw new NotFoundException();
    u.points += pts;
    u.level = Math.max(1, Math.floor(u.points / 200) + 1);
    return this.repo.save(u);
  }

  listTeachers() {
    return this.repo.find({ where: { role: Role.TEACHER } });
  }

  async generateLinkCode(): Promise<string> {
    let code: string;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      code = 'TAH-' + Math.floor(1000 + Math.random() * 9000);
      const existing = await this.repo.findOne({ where: { linkCode: code } });
      if (!existing) break;
    }
    return code;
  }
}
