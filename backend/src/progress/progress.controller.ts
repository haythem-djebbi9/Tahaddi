import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ProgressService } from './progress.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles.enum';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.STUDENT)
@Controller('progress')
export class ProgressController {
  constructor(private progress: ProgressService) {}

  @Post('complete')
  complete(
    @CurrentUser() user: AuthUser,
    @Body() body: { lessonId: string; score?: number; timeSpentSec?: number },
  ) {
    return this.progress.completeLesson(user.id, body.lessonId, body.score, body.timeSpentSec);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.progress.summary(user.id);
  }

  @Get('course/:courseId')
  course(@CurrentUser() user: AuthUser, @Param('courseId') courseId: string) {
    return this.progress.courseProgress(user.id, courseId);
  }
}
