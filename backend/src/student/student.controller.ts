import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { StudentService } from './student.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles.enum';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.STUDENT)
@Controller('student')
export class StudentController {
  constructor(private student: StudentService) {}

  @Get('home')
  home(@CurrentUser() user: AuthUser) {
    return this.student.home(user.id);
  }

  @Get('courses')
  myCourses(@CurrentUser() user: AuthUser) {
    return this.student.myCourses(user.id);
  }

  @Post('enroll')
  enroll(@CurrentUser() user: AuthUser, @Body('courseId') courseId: string) {
    return this.student.enroll(user.id, courseId);
  }
}
