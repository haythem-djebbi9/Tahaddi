import { Body, Controller, Delete, Get, Header, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { CommunityService, CATEGORY_LABELS } from './community.service';
import { ConsultationAdminDto, ConsultationDto, ReviewDto, ReviewStatusDto, SalonDto, SalonRegisterDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtGuard } from '../common/optional-jwt.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles.enum';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { REGIONS } from '../common/regions';

@Controller()
export class CommunityController {
  constructor(private community: CommunityService) {}

  @Get('regions')
  regions() {
    return REGIONS;
  }

  // ---------- reviews (آراء الأولياء) ----------
  @Get('reviews/public')
  publicReviews(@Query('limit') limit?: string) {
    return this.community.publicReviews(Number(limit) || 24);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARENT)
  @Post('reviews')
  addReview(@CurrentUser() user: AuthUser, @Body() dto: ReviewDto) {
    return this.community.addReview(user.id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARENT)
  @Get('reviews/mine')
  myReviews(@CurrentUser() user: AuthUser) {
    return this.community.myReviews(user.id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('reviews/admin')
  adminReviews(@Query('status') status?: string) {
    return this.community.adminReviews(status);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Put('reviews/admin/:id')
  setReview(@Param('id') id: string, @Body() dto: ReviewStatusDto) {
    return this.community.setReviewStatus(id, dto.status);
  }

  // ---------- consultations (الاستشارات) ----------
  @Get('consultations/categories')
  categories() {
    return CATEGORY_LABELS;
  }

  @UseGuards(OptionalJwtGuard)
  @Post('consultations')
  request(@Body() dto: ConsultationDto, @CurrentUser() user?: AuthUser) {
    return this.community.requestConsultation(dto, user?.id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('consultations/mine')
  myConsultations(@CurrentUser() user: AuthUser) {
    return this.community.myConsultations(user.id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('consultations/admin')
  adminConsultations(@Query('status') status?: string, @Query('category') category?: string, @Query('region') region?: string) {
    return this.community.adminConsultations({ status, category, region });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('consultations/admin/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="consultations.csv"')
  exportCsv() {
    return this.community.consultationsCsv();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Put('consultations/admin/:id')
  updateConsultation(@Param('id') id: string, @Body() dto: ConsultationAdminDto) {
    return this.community.updateConsultation(id, dto);
  }

  // ---------- salons & events (الصالونات والفعاليات) ----------
  @Get('salons/public')
  publicSalons(@Query('region') region?: string) {
    return this.community.publicSalons(region);
  }

  @UseGuards(OptionalJwtGuard)
  @Post('salons/:id/register')
  registerSalon(@Param('id') id: string, @Body() dto: SalonRegisterDto, @CurrentUser() user?: AuthUser) {
    return this.community.registerSalon(id, dto, user?.id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('salons/admin')
  adminSalons() {
    return this.community.adminSalons();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('salons/admin')
  createSalon(@Body() dto: SalonDto) {
    return this.community.createSalon(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Put('salons/admin/:id')
  updateSalon(@Param('id') id: string, @Body() dto: SalonDto) {
    return this.community.updateSalon(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Delete('salons/admin/:id')
  removeSalon(@Param('id') id: string) {
    return this.community.removeSalon(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('salons/admin/:id/registrations')
  registrations(@Param('id') id: string) {
    return this.community.salonRegistrations(id);
  }
}
