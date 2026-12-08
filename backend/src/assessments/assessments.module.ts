import {
  BadRequestException, Body, Controller, Delete, Get, Module, Param, ParseUUIDPipe, Post, Put, UploadedFile, UploadedFiles, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { readFileSync } from 'fs';
import { Assessment, AssessmentAttempt, TestRequest } from './assessment.entities';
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

// photos (or a PDF) of the pages a child wrote a paper test on
const answerStorage = diskStorage({
  destination: join(process.cwd(), 'uploads'),
  filename: (_req, file, cb) => cb(null, `answer-${Date.now()}-${Math.round(Math.random() * 1e6)}${(extname(file.originalname) || '.jpg').toLowerCase()}`),
});
const ANSWER_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'];
const pdfOnly = (_req: any, file: Express.Multer.File, cb: (e: Error | null, ok: boolean) => void) => {
  const ok = file.mimetype === 'application/pdf';
  cb(ok ? null : new BadRequestException('يُقبل ملف PDF فقط'), ok);
};

@Controller('assessments')
class AssessmentsController {
  constructor(private s: AssessmentsService) {}

  // ---------- admin ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/extract')
  @UseInterceptors(FileInterceptor('file', {
    storage, limits: { fileSize: 15 * 1024 * 1024 }, fileFilter: pdfOnly,
  }))
  extract(@UploadedFile() file: Express.Multer.File, @Body('hint') hint?: string) {
    if (!file) throw new BadRequestException('لم يتم رفع أي ملف');
    return this.s.extractFromPdf(`/uploads/${file.filename}`, readFileSync(file.path), hint);
  }

  /** Paper test: keep the PDF as it is (no AI reading). */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/upload')
  @UseInterceptors(FileInterceptor('file', { storage, limits: { fileSize: 15 * 1024 * 1024 }, fileFilter: pdfOnly }))
  upload(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('لم يتم رفع أي ملف');
    return { url: `/uploads/${file.filename}`, name: file.originalname };
  }

  // ----- level-test requests from parents -----
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/requests')
  requests() {
    return this.s.adminRequests();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/requests/:id/send')
  sendRequest(@Param('id', ParseUUIDPipe) id: string, @Body() dto: { assessmentId?: string; adminNote?: string }) {
    if (!dto?.assessmentId || !/^[0-9a-f-]{36}$/i.test(dto.assessmentId)) throw new BadRequestException('اختر الاختبار الذي تريد إرساله');
    return this.s.sendForRequest(id, dto.assessmentId, dto.adminNote);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/requests/:id/decline')
  decline(@Param('id', ParseUUIDPipe) id: string, @Body() dto: { adminNote?: string }) {
    return this.s.declineRequest(id, dto?.adminNote);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/:id/send')
  sendTo(@Param('id', ParseUUIDPipe) id: string, @Body() dto: { studentIds?: string[]; adminNote?: string }) {
    if (!Array.isArray(dto?.studentIds) || dto.studentIds.some((x) => !/^[0-9a-f-]{36}$/i.test(String(x)))) throw new BadRequestException('اختر طفلاً واحداً على الأقل');
    return this.s.sendToStudents(id, dto.studentIds, dto.adminNote);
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
  @Roles(Role.PARENT)
  @Post('requests')
  ask(@CurrentUser() user: AuthUser, @Body() dto: { studentId?: string; note?: string }) {
    if (!dto?.studentId || !/^[0-9a-f-]{36}$/i.test(dto.studentId)) throw new BadRequestException('اختر الطفل');
    return this.s.requestTest(user.id, dto.studentId, dto.note);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARENT, Role.ADMIN)
  @Get('requests/child/:studentId')
  childRequests(@CurrentUser() user: AuthUser, @Param('studentId', ParseUUIDPipe) studentId: string) {
    return this.s.childRequests(user.id, studentId, user.role === Role.ADMIN);
  }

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
  @Post(':id/submit-paper')
  @UseInterceptors(FilesInterceptor('files', 8, {
    storage: answerStorage, limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const ok = ANSWER_TYPES.includes(file.mimetype);
      cb(ok ? null : new BadRequestException('أرسل صوراً (JPG أو PNG) أو ملف PDF'), ok);
    },
  }))
  submitPaper(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser, @UploadedFiles() files: Express.Multer.File[], @Body('timeSpentSec') t?: string) {
    return this.s.submitPaper(id, user.id, (files || []).map((f) => `/uploads/${f.filename}`), Number(t) || 0);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT)
  @Get(':id/result')
  result(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.s.myResult(id, user.id);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Assessment, AssessmentAttempt, TestRequest, User, ParentLink])],
  providers: [AssessmentsService],
  controllers: [AssessmentsController],
  exports: [AssessmentsService],
})
export class AssessmentsModule {}
