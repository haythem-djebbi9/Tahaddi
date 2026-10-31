import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Progress } from './progress.entity';
import { ProgressService } from './progress.service';
import { ProgressController } from './progress.controller';
import { Lesson } from '../courses/lesson.entity';
import { Enrollment } from '../courses/enrollment.entity';
import { UsersModule } from '../users/users.module';
import { PackagesModule } from '../packages/packages.module';

@Module({
  imports: [TypeOrmModule.forFeature([Progress, Lesson, Enrollment]), UsersModule, PackagesModule],
  providers: [ProgressService],
  controllers: [ProgressController],
  exports: [ProgressService, TypeOrmModule],
})
export class ProgressModule {}
