import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { existsSync } from 'fs';

const FRONTEND_DIST = join(process.cwd(), '..', 'frontend', 'dist');

import { AiModule } from './ai/ai.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CoursesModule } from './courses/courses.module';
import { SeoModule } from './seo/seo.module';
import { ParentModule } from './parent/parent.module';
import { ProgressModule } from './progress/progress.module';
import { StudentModule } from './student/student.module';
import { GamesModule } from './games/games.module';
import { ProductsModule } from './products/products.module';
import { AdminModule } from './admin/admin.module';
import { PackagesModule } from './packages/packages.module';
import { OrdersModule } from './orders/orders.module';
import { PartnersModule } from './partners/partners.module';
import { CommunityModule } from './community/community.module';
import { ProgramsModule } from './programs/programs.module';
import { AssessmentsModule } from './assessments/assessments.module';
import { StudioModule } from './studio/studio.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ShowcaseModule } from './showcase/showcase.module';
import { SiteModule } from './site/site.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ServeStaticModule.forRoot(
      {
        rootPath: join(process.cwd(), 'uploads'),
        serveRoot: '/uploads',
      },
      // delivery: the built website (frontend/dist) is served by the backend too, so everything runs on one address
      ...(existsSync(FRONTEND_DIST)
        ? [{ rootPath: FRONTEND_DIST, exclude: ['/api/(.*)', '/uploads/(.*)'] }]
        : []),
    ),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DB_HOST'),
        port: Number(config.get('DB_PORT')),
        username: config.get('DB_USER'),
        password: config.get('DB_PASS'),
        database: config.get('DB_NAME'),
        autoLoadEntities: true,
        // the schema follows the entities at start-up (no migration files); DB_SYNC=false freezes it
        synchronize: config.get('DB_SYNC') !== 'false',
        extra: { max: Number(config.get('DB_POOL') || 10) },
      }),
    }),
    AiModule,
    NotificationsModule,
    AuthModule,
    UsersModule,
    CoursesModule,
    SeoModule,
    ParentModule,
    ProgressModule,
    StudentModule,
    GamesModule,
    ProductsModule,
    AdminModule,
    PackagesModule,
    OrdersModule,
    PartnersModule,
    CommunityModule,
    ProgramsModule,
    AssessmentsModule,
    StudioModule,
    ShowcaseModule,
    SiteModule,
  ],
})
export class AppModule {}
