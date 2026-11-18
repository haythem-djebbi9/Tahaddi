import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { SeoService, SeoInput } from './seo.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles.enum';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('seo')
export class SeoController {
  constructor(private seo: SeoService) {}

  // Live scoring while typing in the course form (fast, deterministic).
  @Post('analyze')
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  analyze(@Body() dto: SeoInput) {
    return this.seo.analyze(dto);
  }

  // Full analysis + AI suggestions (meta, keywords, FAQ) via Gemini.
  @Post('suggest')
  @Roles(Role.TEACHER, Role.ADMIN, Role.PARTNER)
  suggest(@Body() dto: SeoInput) {
    return this.seo.analyzeWithAI(dto);
  }
}
