import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { OptionalJwtGuard } from '../common/optional-jwt.guard';
import { OrdersService, DELIVERY_FEE, FREE_DELIVERY_FROM } from './orders.service';
import { CreateOrderDto, UpdateOrderDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles.enum';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';


@Controller('orders')
export class OrdersController {
  constructor(private orders: OrdersService) {}

  // ---------- customers ----------
  @Get('config')
  config() {
    return { deliveryFee: DELIVERY_FEE, freeDeliveryFrom: FREE_DELIVERY_FROM, paymentMethod: 'الدفع عند الاستلام' };
  }

  @UseGuards(OptionalJwtGuard)
  @Post()
  create(@Body() dto: CreateOrderDto, @CurrentUser() user?: AuthUser) {
    return this.orders.create(dto, user?.id);
  }

  @Get('track')
  track(@Query('number') number: string, @Query('phone') phone: string) {
    return this.orders.track(number, phone);
  }

  @UseGuards(JwtAuthGuard)
  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.orders.mine(user.id);
  }

  // ---------- admin ----------
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/all')
  list(@Query('status') status?: string, @Query('q') q?: string) {
    return this.orders.list(status, q);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/stats')
  stats() {
    return this.orders.stats();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Put('admin/:id')
  update(@Param('id') id: string, @Body() dto: UpdateOrderDto) {
    return this.orders.update(id, dto);
  }
}
