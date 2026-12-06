import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { PackagesService, GRADES } from './packages.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles.enum';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';

@Controller('packages')
export class PackagesController {
  constructor(private packs: PackagesService) {}

  // ---------- public ----------
  @Get('subjects')
  subjects() { return this.packs.listSubjects(); }

  @Get('grades')
  grades() { return GRADES; }

  @Get('public')
  listPublic(@Query('subjectId') subjectId?: string, @Query('grade') grade?: string) {
    return this.packs.listPublic(subjectId, grade);
  }

  // ---------- student ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT)
  @Get('mine')
  mine(@CurrentUser() user: AuthUser) { return this.packs.forStudent(user.id); }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT)
  @Post(':id/request')
  request(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body('message') message?: string) {
    return this.packs.request(user.id, id, { id: user.id, role: user.role }, message);
  }

  // ---------- parent (for a linked child) ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARENT, Role.ADMIN)
  @Get('child/:studentId')
  async child(@CurrentUser() user: AuthUser, @Param('studentId') studentId: string) {
    if (user.role !== Role.ADMIN) await this.packs.assertParentOf(user.id, studentId);
    return this.packs.forStudent(studentId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARENT)
  @Post(':id/request-for/:studentId')
  async requestFor(@CurrentUser() user: AuthUser, @Param('id') id: string,
    @Param('studentId') studentId: string, @Body('message') message?: string) {
    await this.packs.assertParentOf(user.id, studentId);
    return this.packs.request(studentId, id, { id: user.id, role: user.role }, message);
  }

  // ---------- admin: subjects ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('subjects')
  createSubject(@Body() dto: any) { return this.packs.createSubject(dto); }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Put('subjects/:id')
  updateSubject(@Param('id') id: string, @Body() dto: any) { return this.packs.updateSubject(id, dto); }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Delete('subjects/:id')
  removeSubject(@Param('id') id: string) { return this.packs.removeSubject(id); }

  // ---------- admin: packages ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/all')
  all() { return this.packs.listAll(); }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/students')
  students() { return this.packs.listStudents(); }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/requests')
  requests(@Query('status') status?: string) { return this.packs.listRequests(status); }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/requests/:id/approve')
  approve(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body('note') note?: string) {
    return this.packs.approve(id, user.id, note);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/requests/:id/reject')
  reject(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body('note') note?: string) {
    return this.packs.reject(id, user.id, note);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/requests/:id/revoke')
  revoke(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body('note') note?: string) {
    return this.packs.revoke(id, user.id, note);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('admin/grant')
  grant(@CurrentUser() user: AuthUser, @Body() body: { studentId: string; packageId: string }) {
    return this.packs.grant(body.studentId, body.packageId, user.id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post()
  create(@Body() dto: any) { return this.packs.create(dto); }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Put(':id')
  update(@Param('id') id: string, @Body() dto: any) { return this.packs.update(id, dto); }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) { return this.packs.remove(id); }

  // keep last: matches any id
  @Get(':id')
  one(@Param('id') id: string) { return this.packs.findOne(id); }
}
