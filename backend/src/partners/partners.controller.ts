import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { PartnersService } from './partners.service';
import { AdminPartnerDto, ApplyPartnerDto, GroupCoursesDto, GroupDto, GroupStudentDto, UpdatePartnerDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles.enum';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';

@Controller('partners')
export class PartnersController {
  constructor(private partners: PartnersService) {}

  // ---------- public ----------
  @Post('apply')
  apply(@Body() dto: ApplyPartnerDto) {
    return this.partners.apply(dto);
  }

  @Get('directory')
  directory(@Query('region') region?: string) {
    return this.partners.directory(region);
  }

  // ---------- partner ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER)
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.partners.me(user.id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER)
  @Put('me')
  updateMe(@CurrentUser() user: AuthUser, @Body() dto: UpdatePartnerDto) {
    return this.partners.updateMe(user.id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER)
  @Get('groups')
  groups(@CurrentUser() user: AuthUser) {
    return this.partners.listGroups(user.id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER)
  @Post('groups')
  createGroup(@CurrentUser() user: AuthUser, @Body() dto: GroupDto) {
    return this.partners.createGroup(user.id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER)
  @Get('groups/:id')
  group(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.partners.groupDetail(user.id, id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER)
  @Put('groups/:id')
  updateGroup(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: GroupDto) {
    return this.partners.updateGroup(user.id, id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER)
  @Delete('groups/:id')
  removeGroup(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.partners.removeGroup(user.id, id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER)
  @Post('groups/:id/students')
  addStudent(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: GroupStudentDto) {
    return this.partners.addStudent(user.id, id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER)
  @Delete('groups/:id/students/:studentId')
  removeMember(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('studentId') studentId: string) {
    return this.partners.removeMember(user.id, id, studentId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER)
  @Put('groups/:id/courses')
  setCourses(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: GroupCoursesDto) {
    return this.partners.setCourses(user.id, id, dto.courseIds);
  }

  // ---------- students ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT)
  @Post('student/join')
  join(@CurrentUser() user: AuthUser, @Body('code') code: string) {
    return this.partners.join(user.id, code);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.STUDENT)
  @Get('student/groups')
  myGroups(@CurrentUser() user: AuthUser) {
    return this.partners.studentGroups(user.id);
  }

  // ---------- admin ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/all')
  adminList(@Query('status') status?: string) {
    return this.partners.adminList(status);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/students')
  adminStudents(@Query('partnerId') partnerId?: string, @Query('q') q?: string) {
    return this.partners.adminStudents({ partnerId, q });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/:id')
  adminDetail(@Param('id') id: string) {
    return this.partners.adminDetail(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Put('admin/:id')
  adminUpdate(@Param('id') id: string, @Body() dto: AdminPartnerDto) {
    return this.partners.adminUpdate(id, dto);
  }
}
