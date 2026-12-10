import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import {
  ChangePasswordDto,
  LoginDto,
  SendEmailOtpDto,
  SendOtpDto,
  VerifyEmailOtpDto,
  VerifyOtpDto,
} from './dto/auth.dto';
import { ApiResponse, UserDto } from '@medical-proj/shared-models';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * POST /api/auth/send-otp
   * Generates a 6-digit cryptographic OTP, caches it in Redis for 300s,
   * and dispatches it via SMS / WhatsApp.
   */
  @Post('send-otp')
  @HttpCode(HttpStatus.OK)
  async sendOtp(
    @Body() dto: SendOtpDto,
  ): Promise<ApiResponse<Awaited<ReturnType<AuthService['sendOtp']>>>> {
    const data = await this.authService.sendOtp(dto);
    return {
      success: true,
      message: 'OTP dispatched successfully via SMS / WhatsApp',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * POST /api/auth/verify-otp
   * Validates the 6-digit OTP (or master OTP '123456' in dev mode),
   * auto-provisions a PATIENT account if new, and issues JWT access & refresh tokens.
   */
  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  async verifyOtp(
    @Body() dto: VerifyOtpDto,
  ): Promise<ApiResponse<Awaited<ReturnType<AuthService['verifyOtp']>>>> {
    const data = await this.authService.verifyOtp(dto);
    return {
      success: true,
      message: 'OTP verified successfully and user is logged in',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * POST /api/auth/verify-otp-only
   * Validates the 6-digit OTP and returns { verified: boolean } without issuing a session.
   */
  @Post('verify-otp-only')
  @HttpCode(HttpStatus.OK)
  async verifyOtpOnly(@Body() dto: VerifyOtpDto): Promise<ApiResponse<{ verified: boolean }>> {
    const verified = await this.authService.verifyOtpOnly(dto);
    return {
      success: verified,
      message: verified ? 'OTP verified successfully' : 'Invalid or expired OTP',
      data: { verified },
      timestamp: new Date().toISOString(),
    };
  }

  @Post('send-email-otp')
  @HttpCode(HttpStatus.OK)
  async sendEmailOtp(
    @Body() dto: SendEmailOtpDto,
  ): Promise<ApiResponse<Awaited<ReturnType<AuthService['sendEmailOtp']>>>> {
    const data = await this.authService.sendEmailOtp(dto);
    return {
      success: true,
      message: 'Email OTP dispatched successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  @Post('verify-email-otp')
  @HttpCode(HttpStatus.OK)
  async verifyEmailOtp(
    @Body() dto: VerifyEmailOtpDto,
  ): Promise<ApiResponse<Awaited<ReturnType<AuthService['verifyEmailOtp']>>>> {
    const data = await this.authService.verifyEmailOtp(dto);
    return {
      success: true,
      message: 'Email OTP verified successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * POST /api/auth/login
   * Authenticates Doctors, Clinic Admins, and Super Admins using Email + Bcrypt password.
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
  ): Promise<ApiResponse<Awaited<ReturnType<AuthService['login']>>>> {
    const data = await this.authService.login(dto);
    return {
      success: true,
      message: 'User logged in successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('check-availability')
  async checkAvailability(
    @Query('phone') phone?: string,
    @Query('email') email?: string,
    @Query('scope') scope?: 'user' | 'doctor' | 'staff',
  ): Promise<ApiResponse<Awaited<ReturnType<AuthService['checkAvailability']>>>> {
    const data = await this.authService.checkAvailability({ phone, email, scope });
    return {
      success: true,
      message: 'Availability checked successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async changePassword(
    @CurrentUser() user: UserDto,
    @Body() dto: ChangePasswordDto,
  ): Promise<ApiResponse<Awaited<ReturnType<AuthService['changePassword']>>>> {
    const data = await this.authService.changePassword(user.id, dto);
    return {
      success: true,
      message: 'Password updated successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getProfile(@CurrentUser() user: UserDto): ApiResponse<UserDto> {
    return {
      success: true,
      message: 'User profile retrieved successfully',
      data: user,
      timestamp: new Date().toISOString(),
    };
  }
}

// @HttpCode(HttpStatus.OK): In NestJS, POST routes default to 201 Created. For actions like login, send-otp, and verify-otp, returning standard 200 OK complies with the contract in api-details.md.

// Type-Safe ApiResponse<T>: Every endpoint returns the standardized { success, message, data, timestamp } envelope defined in @medical-proj/shared-models.

// Automatic DTO Validation: @Body() dto: SendOtpDto / VerifyOtpDto / LoginDto triggers NestJS's global ValidationPipe with class-validator.
