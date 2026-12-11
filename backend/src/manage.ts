/**
 * Server administration from the command line (used on the VPS, inside the container):
 *
 *   node dist/manage.js admin <email> <password> [full name]   create the admin account, or reset its password
 *   node dist/manage.js password <email|username> <password>   give any account a new password
 *   node dist/manage.js demo off|on|status                     suspend / reactivate the demonstration accounts
 *   node dist/manage.js has-data                               exit 0 when the database already has accounts
 */
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { AppModule } from './app.module';
import { User } from './users/user.entity';
import { Role } from './common/roles.enum';

/** Accounts created by the demonstration content (seed.ts), all with public passwords. */
export const DEMO_EMAILS = ['admin', 'teacher', 'parent', 'student', 'partner', 'amine', 'salma'].map((x) => `${x}@tahaddi.kids`);

const USAGE = `Utilisation :
  manage admin <email> <password> [full name]
  manage password <email|username> <password>
  manage demo off|on|status
  manage has-data`;

function fail(msg: string): never {
  console.error('✗ ' + msg);
  process.exit(1);
}

function strong(p: string) {
  if (!p || p.length < 10) fail('le mot de passe doit avoir au moins 10 caractères');
}

async function main() {
  const [cmd, ...args] = process.argv.slice(2);
  if (!cmd || !['admin', 'password', 'demo', 'has-data'].includes(cmd)) fail(USAGE);

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  const users = app.get<Repository<User>>(getRepositoryToken(User));
  const find = (login: string) =>
    users.createQueryBuilder('u').addSelect('u.password')
      .where('LOWER(u.email) = LOWER(:v) OR LOWER(u.username) = LOWER(:v)', { v: login.trim() }).getOne();

  try {
    if (cmd === 'has-data') {
      const n = await users.count();
      console.log(`${n} compte(s)`);
      process.exitCode = n > 0 ? 0 : 3;
    }

    if (cmd === 'admin') {
      const [email, password, ...name] = args;
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('adresse e-mail invalide\n' + USAGE);
      if (DEMO_EMAILS.includes(email.toLowerCase())) fail('choisissez votre propre adresse, pas un compte de démonstration');
      strong(password);
      const hash = await bcrypt.hash(password, 10);
      const u = await find(email);
      if (u) {
        await users.update(u.id, { password: hash, role: Role.ADMIN, active: true });
        console.log(`✓ ${u.email} : mot de passe changé, administrateur, actif`);
      } else {
        const created = await users.save(users.create({ email: email.trim().toLowerCase(), password: hash, fullName: name.join(' ') || 'إدارة تحدي', role: Role.ADMIN }));
        console.log(`✓ administrateur créé : ${created.email}`);
      }
    }

    if (cmd === 'password') {
      const [login, password] = args;
      if (!login) fail(USAGE);
      strong(password);
      const u = await find(login);
      if (!u) fail(`aucun compte « ${login} »`);
      await users.update(u.id, { password: await bcrypt.hash(password, 10) });
      console.log(`✓ nouveau mot de passe pour ${u.email}`);
    }

    if (cmd === 'demo') {
      const mode = args[0];
      if (!['off', 'on', 'status'].includes(mode)) fail(USAGE);
      if (mode === 'off') {
        // never lock the site out: another active administrator must exist
        const others = await users.createQueryBuilder('u')
          .where('u.role = :r AND u.active = true AND LOWER(u.email) NOT IN (:...demo)', { r: Role.ADMIN, demo: DEMO_EMAILS }).getCount();
        if (!others) fail("créez d'abord votre propre administrateur :  manage admin <email> <mot de passe>");
      }
      if (mode !== 'status') await users.update({ email: In(DEMO_EMAILS) }, { active: mode === 'on' });
      const list = await users.find({ where: { email: In(DEMO_EMAILS) }, order: { email: 'ASC' } });
      for (const u of list) console.log(`  ${u.active ? 'actif    ' : 'suspendu '}  ${u.email}`);
      if (!list.length) console.log('  aucun compte de démonstration');
    }
  } finally {
    await app.close();
  }
}

main().catch((e) => fail(e?.message || String(e)));
