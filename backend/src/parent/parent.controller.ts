import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ParentService } from './parent.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles.enum';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { CreateChildDto } from '../auth/dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.PARENT, Role.ADMIN)
@Controller('parent')
export class ParentController {
  constructor(private parent: ParentService) {}

  @Post('children')
  createChild(@CurrentUser() user: AuthUser, @Body() dto: CreateChildDto) {
    return this.parent.createChild(user.id, dto);
  }

  @Post('link')
  link(@CurrentUser() user: AuthUser, @Body('code') code: string) {
    return this.parent.linkByCode(user.id, code);
  }

  @Get('children')
  children(@CurrentUser() user: AuthUser) {
    return this.parent.myChildren(user.id);
  }

  @Get('children/:studentId')
  overview(@CurrentUser() user: AuthUser, @Param('studentId') studentId: string) {
    return this.parent.childOverview(user.id, studentId, user.role === Role.ADMIN);
  }

  /** A child forgot the password: the parent sets a new one. */
  @Post('children/:studentId/password')
  setPassword(@CurrentUser() user: AuthUser, @Param('studentId') studentId: string, @Body('password') password: string) {
    return this.parent.setChildPassword(user.id, studentId, password);
  }

  @Delete('children/:studentId')
  unlink(@CurrentUser() user: AuthUser, @Param('studentId') studentId: string) {
    return this.parent.unlink(user.id, studentId);
  }
}
