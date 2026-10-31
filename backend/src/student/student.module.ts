import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Enrollment } from '../courses/enrollment.entity';
import { Course } from '../courses/course.entity';
import { StudentService } from './student.service';
import { StudentController } from './student.controller';
import { ProgressModule } from '../progress/progress.module';
import { PackagesModule } from '../packages/packages.module';

@Module({
  imports: [TypeOrmModule.forFeature([Enrollment, Course]), ProgressModule, PackagesModule],
  providers: [StudentService],
  controllers: [StudentController],
})
export class StudentModule {}
