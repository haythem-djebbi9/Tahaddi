import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { RegisterDto, LoginDto } from './dto';
import { Role } from '../common/roles.enum';
import { User } from '../users/user.entity';
import { isRegion } from '../common/regions';

@Injectable()
export class AuthService {
  constructor(
    private users: UsersService,
    private jwt: JwtService,
  ) {}

  private sign(user: User) {
    const payload = { sub: user.id, email: user.email, role: user.role, fullName: user.fullName };
    return this.jwt.sign(payload);
  }

  private publicUser(u: User) {
    const { password, ...rest } = u as any;
    return rest;
  }

  async register(dto: RegisterDto) {
    const existing = await this.users.findByEmail(dto.email);
    if (existing) throw new ConflictException('هذا البريد الإلكتروني مستخدم بالفعل');

    const role = dto.role || Role.STUDENT;
    const hash = await bcrypt.hash(dto.password, 10);
    const linkCode = role === Role.STUDENT ? await this.users.generateLinkCode() : null;

    const user = await this.users.create({
      email: dto.email,
      password: hash,
      fullName: dto.fullName,
      role,
      age: dto.age,
      linkCode,
      region: isRegion(dto.region) ? dto.region : null,
      phone: dto.phone || null,
    });
    return { token: this.sign(user), user: this.publicUser(user) };
  }

  async login(dto: LoginDto) {
    const user = await this.users.findByLogin(dto.email);
    if (!user) throw new UnauthorizedException('بيانات الدخول غير صحيحة');
    const ok = await bcrypt.compare(dto.password, user.password);
    if (!ok) throw new UnauthorizedException('بيانات الدخول غير صحيحة');
    if (!user.active) throw new UnauthorizedException('هذا الحساب موقوف، تواصل مع إدارة تحدي');
    return { token: this.sign(user), user: this.publicUser(user) };
  }

  async me(id: string) {
    const u = await this.users.findById(id);
    return this.publicUser(u);
  }
}
