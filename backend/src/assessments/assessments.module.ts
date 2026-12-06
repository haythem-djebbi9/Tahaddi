import {
  BadRequestException, Body, Controller, Delete, Get, Module, Param, Post, Put, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { readFileSync } from 'fs';
import { Assessment, AssessmentAttempt } from './assessment.entities';
import { AssessmentsService } from './assessments.service';
import { User } from '../users/user.entity';
import { ParentLink } from '../parent/parent-link.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles.enum';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';

const storage = diskStorage({
  destination: join(process.cwd(), 'uploads'),
  filename: (_req, file, cb) => cb(null, `test-${Date.now()}-${Math.round(Math.random() * 1e6)}${extname(file.originalname) || '.pdf'}`),
});

@Controller('assessments')
class AssessmentsController {
  constructor(private s: AssessmentsService) {}

  // ---------- admin ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/extract')
  @UseInterceptors(FileInterceptor('file', {
    storage, limits: { fileSize: 15 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const ok = file.mimetype === 'application/pdf';
      cb(ok ? null : new BadRequestException('يُقبل ملف PDF فقط'), ok);
    },
  }))
  extract(@UploadedFile() file: Express.Multer.File, @Body('hint') hint?: string) {
    if (!file) throw new BadRequestException('لم يتم رفع أي ملف');
    return this.s.extractFromPdf(`/uploads/${file.filename}`, readFileSync(file.path), hint);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/generate')
  generate(@Body() dto: { topic: string; grade?: string; subject?: string; age?: number; count?: number }) {
    if (!dto?.topic?.trim()) throw new BadRequestException('اكتب موضوع الاختبار');
    return this.s.generate(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/all')
  list() {
    return this.s.adminList();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/:id')
  detail(@Param('id') id: string) {
    return this.s.adminDetail(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin')
  create(@Body() dto: any, @CurrentUser() user: AuthUser) {
    return this.s.create(dto, user.id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Put('admin/:id')
  update(@Param('id') id: string, @Body() dto: any) {
    return this.s.update(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Delete('admin/:id')
  remove(@Param('id') id: string) {
    return this.s.remove(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/:id/ai-grade-all')
  gradeAll(@Param('id') id: string) {
    return this.s.aiGradeAll(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/attempts/:id/ai-grade')
  aiGrade(@Param('id') id: string) {
    return this.s.aiGrade(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Put('admin/attempts/:id')
  review(@Param('id') id: string, @Body() dto: any) {
    return this.s.review(id, dto || {});
  }

  // ---------- parents ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARENT, Role.ADMIN)
  @Get('child/:studentId')
  child(@CurrentUser() user: AuthUser, @Param('studentId') studentId: string) {
    return this.s.forChild(user.id, studentId, user.role === Role.ADMIN);
  }

  // ---------- students ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT)
  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.s.forStudent(user.id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT)
  @Get(':id/take')
  take(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.s.take(id, user.id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT)
  @Post(':id/submit')
  submit(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body() body: { answers: Record<string, any>; timeSpentSec?: number }) {
    return this.s.submit(id, user.id, body?.answers || {}, body?.timeSpentSec);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT)
  @Get(':id/result')
  result(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.s.myResult(id, user.id);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Assessment, AssessmentAttempt, User, ParentLink])],
  providers: [AssessmentsService],
  controllers: [AssessmentsController],
  exports: [AssessmentsService],
})
export class AssessmentsModule {}
