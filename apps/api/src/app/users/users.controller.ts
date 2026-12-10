import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ApiResponse, UserRole } from '@medical-proj/shared-models';
import { UsersService } from './users.service';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * POST /api/users
   * Create a user with all application fields.
   * Allows bootstrapping when no SUPER_ADMIN exists yet; otherwise requires SUPER_ADMIN JWT.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createUser(
    @Body() dto: CreateUserDto,
    @Req() req: { headers?: { authorization?: string } },
  ): Promise<ApiResponse<Awaited<ReturnType<UsersService['createUser']>>>> {
    const hasSuperAdmin = await this.usersService.hasSuperAdmin();
    if (hasSuperAdmin) {
      const authHeader = req.headers?.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
      if (!token) {
        throw new UnauthorizedException('Authorization Bearer token is required');
      }
      let payload: { role?: string };
      try {
        payload = await this.jwtService.verifyAsync(token, {
          secret: this.configService.get<string>(
            'JWT_ACCESS_SECRET',
            'development_jwt_access_secret_key_minimum_32_characters_long',
          ),
        });
      } catch {
        throw new UnauthorizedException('Invalid or expired access token');
      }
      if (payload.role !== UserRole.SUPER_ADMIN) {
        throw new ForbiddenException('Only SUPER_ADMIN can create users');
      }
    }

    const data = await this.usersService.createUser(dto);
    return {
      success: true,
      message: 'User created successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * PATCH /api/users/:id
   * Edit an existing user by ID. Restricted to SUPER_ADMIN.
   */
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async updateUser(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<ApiResponse<Awaited<ReturnType<UsersService['updateUser']>>>> {
    const data = await this.usersService.updateUser(id, dto);
    return {
      success: true,
      message: 'User updated successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * DELETE /api/users/:id
   * Soft-deactivate a user by ID. Restricted to SUPER_ADMIN.
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async deleteUser(
    @Param('id') id: string,
  ): Promise<ApiResponse<Awaited<ReturnType<UsersService['deleteUser']>>>> {
    const data = await this.usersService.deleteUser(id);
    return {
      success: true,
      message: 'User deactivated successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }
}
