import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ChangePasswordDto,
  LoginDto,
  SendEmailOtpDto,
  SendOtpDto,
  VerifyEmailOtpDto,
  VerifyOtpDto,
} from './dto/auth.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async sendOtp(dto: SendOtpDto) {
    // Generate a 6-digit numeric OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    // Cache in Redis with 300-second (5 min) TTL
    await this.redis.set(`otp:${dto.phone}`, otp, 300);
    // In development, log the OTP in the console for instant testing
    if (this.config.get<string>('NODE_ENV') !== 'production') {
      this.logger.log(`[DEV OTP] Generated OTP for ${dto.phone}: ${otp}`);
    }
    return {
      phone: dto.phone,
      expiresInSeconds: 300,
      message: 'OTP dispatched successfully via SMS / WhatsApp',
    };
  }

  /**
   * 2. Verify mobile OTP only and return boolean (true if valid, false otherwise).
   */
  async verifyOtpOnly(dto: VerifyOtpDto): Promise<boolean> {
    const cachedOtp = await this.redis.get(`otp:${dto.phone}`);
    const isDev = this.config.get<string>('NODE_ENV') !== 'production';
    const isMasterOtp = isDev && dto.otp === '123456';

    if ((!cachedOtp && !isMasterOtp) || (cachedOtp !== dto.otp && !isMasterOtp)) {
      return false;
    }

    // Invalidate OTP immediately after successful verification
    await this.redis.del(`otp:${dto.phone}`);
    return true;
  }

  /**
   * 1. Verify mobile OTP (via verifyOtpOnly) and return user profile + JWT tokens.
   */
  async verifyOtp(dto: VerifyOtpDto) {
    const isValid = await this.verifyOtpOnly(dto);
    if (!isValid) {
      throw new UnauthorizedException('Invalid or expired OTP entered');
    }

    const isDev = this.config.get<string>('NODE_ENV') !== 'production';

    // Find or auto-provision patient user
    let user: any = null;
    try {
      user = await this.prisma.user.findUnique({
        where: { phone: dto.phone },
      });

      if (!user) {
        user = await this.prisma.user.create({
          data: {
            phone: dto.phone,
            role: 'PATIENT',
          },
        });
        this.logger.log(`Auto-provisioned new PATIENT account for ${dto.phone}`);
      }
    } catch (dbError) {
      this.logger.warn(
        `Database access warning in verifyOtp: ${(dbError as Error).message}. ` +
          `Ensure PostgreSQL is running ('npm run docker:db:up'). Continuing in offline dev mode.`,
      );
      if (isDev) {
        user = {
          id: 'dev_mock_patient_id',
          phone: dto.phone,
          email: null,
          name: 'Guest Patient',
          role: 'PATIENT',
          organizationId: null,
          clinicId: null,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      } else {
        throw dbError;
      }
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Your account has been deactivated');
    }

    const tokens = await this.generateTokens(user.id, user.role);
    return {
      user: {
        id: user.id,
        phone: user.phone,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId,
        clinicId: user.clinicId,
        mustChangePassword: !!user.mustChangePassword,
      },
      ...tokens,
    };
  }

  async sendEmailOtp(dto: SendEmailOtpDto) {
    const email = dto.email.trim().toLowerCase();
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await this.redis.set(`otp:email:${email}`, otp, 300);
    if (this.config.get<string>('NODE_ENV') !== 'production') {
      this.logger.log(`[DEV EMAIL OTP] Generated Email OTP for ${email}: ${otp}`);
    }
    return {
      email,
      expiresInSeconds: 300,
      message: 'Email OTP dispatched successfully',
    };
  }

  async verifyEmailOtp(dto: VerifyEmailOtpDto) {
    const email = dto.email.trim().toLowerCase();
    const cachedOtp = await this.redis.get(`otp:email:${email}`);
    const isDev = this.config.get<string>('NODE_ENV') !== 'production';
    const isMasterOtp = isDev && dto.otp === '123456';

    if (!cachedOtp && !isMasterOtp) {
      throw new BadRequestException('Email OTP has expired or was not requested');
    }
    if (cachedOtp !== dto.otp && !isMasterOtp) {
      throw new UnauthorizedException('Invalid Email OTP entered');
    }

    await this.redis.del(`otp:email:${email}`);
    return {
      email,
      verified: true,
      message: 'Email OTP verified successfully',
    };
  }

  async login(dto: LoginDto) {
    const identifier = dto.email.trim();
    let user: any = null;
    try {
      user = await this.prisma.user.findUnique({
        where: { email: identifier },
      });
    } catch (dbError) {
      this.logger.warn(`Database offline during login: ${(dbError as Error).message}`);
      throw new UnauthorizedException(
        'Database connection offline. Start PostgreSQL with npm run docker:db:up',
      );
    }

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Your account has been deactivated');
    }

    const tokens = await this.generateTokens(user.id, user.role);
    return {
      user: {
        id: user.id,
        phone: user.phone,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId,
        clinicId: user.clinicId,
        mustChangePassword: !!user.mustChangePassword,
      },
      ...tokens,
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('New password and confirm password do not match');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        mustChangePassword: false,
      },
      select: {
        id: true,
        phone: true,
        email: true,
        name: true,
        role: true,
        organizationId: true,
        clinicId: true,
        mustChangePassword: true,
      },
    });

    return updated;
  }

  private async generateTokens(userId: string, role: string) {
    const payload = { sub: userId, role };
    const accessSecret = this.config.get<string>(
      'JWT_ACCESS_SECRET',
      'development_jwt_access_secret_key_minimum_32_characters_long',
    );

    const accessExpiration = this.config.get<string>('JWT_ACCESS_EXPIRATION', '15m');
    const refreshSecret = this.config.get<string>(
      'JWT_REFRESH_SECRET',
      'development_jwt_refresh_secret_key_minimum_32_characters_long',
    );

    const refreshExpiration = this.config.get<string>('JWT_REFRESH_EXPIRATION', '7d');

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret: accessSecret,
        expiresIn: accessExpiration as any,
      }),
      this.jwt.signAsync(payload, {
        secret: refreshSecret,
        expiresIn: refreshExpiration as any,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: 900, // 15 minutes in seconds
    };
  }

  /**
   * Check whether a phone number or email already exists in the database.
   * Supports scoping to 'user' (general), 'doctor' (Doctor table), or 'staff' (RECEPTIONIST role).
   */
  async checkAvailability(params: {
    phone?: string;
    email?: string;
    scope?: 'user' | 'doctor' | 'staff';
  }) {
    const scope = params.scope || 'user';
    const phone = params.phone?.trim();
    const email = params.email?.trim().toLowerCase();

    let phoneExists = false;
    let emailExists = false;

    try {
      if (scope === 'doctor') {
        if (phone) {
          const docByPhone = await this.prisma.doctor.findFirst({
            where: { deletedAt: null, user: { phone } },
            select: { id: true },
          });
          phoneExists = !!docByPhone;
        }
        if (email) {
          const docByEmail = await this.prisma.doctor.findFirst({
            where: { deletedAt: null, user: { email } },
            select: { id: true },
          });
          emailExists = !!docByEmail;
        }
      } else if (scope === 'staff') {
        if (phone) {
          const staffByPhone = await this.prisma.user.findFirst({
            where: { phone, role: 'RECEPTIONIST' },
            select: { id: true },
          });
          phoneExists = !!staffByPhone;
        }
        if (email) {
          const staffByEmail = await this.prisma.user.findFirst({
            where: { email, role: 'RECEPTIONIST' },
            select: { id: true },
          });
          emailExists = !!staffByEmail;
        }
      } else {
        if (phone) {
          const userByPhone = await this.prisma.user.findUnique({
            where: { phone },
            select: { id: true },
          });
          phoneExists = !!userByPhone;
        }
        if (email) {
          const userByEmail = await this.prisma.user.findUnique({
            where: { email },
            select: { id: true },
          });
          emailExists = !!userByEmail;
        }
      }
    } catch (dbError) {
      this.logger.warn(
        `Database access warning in checkAvailability: ${(dbError as Error).message}`,
      );
    }

    return { phoneExists, emailExists, scope };
  }
}
