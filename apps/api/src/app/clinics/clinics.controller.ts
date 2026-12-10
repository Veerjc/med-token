import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiResponse, UserRole } from '@medical-proj/shared-models';
import { ClinicsService } from './clinics.service';
import {
  CreateClinicDto,
  CreateClinicHolidayDto,
  CreateOnboardingPartnerDto,
  CreateOrganizationDto,
} from './dto/clinic.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller()
export class ClinicsController {
  constructor(private readonly clinicsService: ClinicsService) {}

  // =========================================================================
  // Organizations
  // =========================================================================

  /**
   * POST /api/organizations
   * Onboard a new Hospital/Clinic Organization.
   * Restricted to: SUPER_ADMIN, CLINIC_ADMIN, ONBOARDING_PARTNER.
   */
  @Post('organizations')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.CLINIC_ADMIN, UserRole.ONBOARDING_PARTNER)
  async createOrganization(
    @Body() dto: CreateOrganizationDto,
  ): Promise<ApiResponse<Awaited<ReturnType<ClinicsService['createOrganization']>>>> {
    const data = await this.clinicsService.createOrganization(dto);
    return {
      success: true,
      message: 'Organization registered successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * GET /api/organizations/search?q=...
   * Public typeahead search for existing organization brand names and org-ids.
   */
  @Get('organizations/search')
  async searchOrganizations(
    @Query('q') q = '',
  ): Promise<ApiResponse<Awaited<ReturnType<ClinicsService['searchOrganizations']>>>> {
    const data = await this.clinicsService.searchOrganizations(q);
    return {
      success: true,
      message: 'Organizations searched successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * POST /api/organizations/partners
   * Create an Onboarding Partner account with auto-generated referral code.
   * Restricted to: SUPER_ADMIN.
   */
  @Post('organizations/partners')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async createPartner(
    @Body() dto: CreateOnboardingPartnerDto,
  ): Promise<ApiResponse<Awaited<ReturnType<ClinicsService['createPartner']>>>> {
    const data = await this.clinicsService.createPartner(dto);
    return {
      success: true,
      message: 'Onboarding partner created successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * GET /api/organizations/partners/search?q=...
   * Public typeahead search for active Field Partners / Referral Codes.
   */
  @Get('organizations/partners/search')
  async searchPartners(
    @Query('q') q = '',
  ): Promise<ApiResponse<Awaited<ReturnType<ClinicsService['searchPartners']>>>> {
    const data = await this.clinicsService.searchPartners(q);
    return {
      success: true,
      message: 'Onboarding partners searched successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * GET /api/organizations/directory/all
   * Master directory feed for Super Admin Console.
   */
  @Get('organizations/directory/all')
  async getMasterDirectory(): Promise<
    ApiResponse<Awaited<ReturnType<ClinicsService['getMasterDirectory']>>>
  > {
    const data = await this.clinicsService.getMasterDirectory();
    return {
      success: true,
      message: 'Master directory retrieved successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  @Patch('organizations/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async updateOrganization(@Param('id') id: string, @Body() body: any) {
    const data = await this.clinicsService.updateOrganization(id, body);
    return {
      success: true,
      message: 'Organization updated successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  @Delete('organizations/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async deleteOrganization(@Param('id') id: string) {
    const data = await this.clinicsService.deleteOrganization(id);
    return {
      success: true,
      message: 'Organization deleted successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  @Patch('clinics/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async updateClinic(@Param('id') id: string, @Body() body: any) {
    const data = await this.clinicsService.updateClinic(id, body);
    return {
      success: true,
      message: 'Clinic updated successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  @Delete('clinics/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async deleteClinic(@Param('id') id: string) {
    const data = await this.clinicsService.deleteClinic(id);
    return {
      success: true,
      message: 'Clinic deleted successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  @Post('organizations/directory/doctors')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async createDirectoryDoctor(@Body() body: any) {
    const data = await this.clinicsService.createDirectoryDoctor(body);
    return {
      success: true,
      message: 'Doctor created successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  @Patch('organizations/directory/doctors/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async updateDirectoryDoctor(@Param('id') id: string, @Body() body: any) {
    const data = await this.clinicsService.updateDirectoryDoctor(id, body);
    return {
      success: true,
      message: 'Doctor updated successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  @Delete('organizations/directory/doctors/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async deleteDirectoryDoctor(@Param('id') id: string) {
    const data = await this.clinicsService.deleteDirectoryDoctor(id);
    return {
      success: true,
      message: 'Doctor deleted successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * GET /api/organizations/:id
   * Retrieve Organization details and all associated clinic branches.
   */
  @Get('organizations/:id')
  @UseGuards(JwtAuthGuard)
  async getOrganization(
    @Param('id') id: string,
  ): Promise<ApiResponse<Awaited<ReturnType<ClinicsService['getOrganization']>>>> {
    const data = await this.clinicsService.getOrganization(id);
    return {
      success: true,
      message: 'Organization retrieved successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  // =========================================================================
  // Clinics
  // =========================================================================

  /**
   * POST /api/clinics
   * Register a physical clinic branch with unique QR slug and default hours.
   * Restricted to: SUPER_ADMIN, CLINIC_ADMIN.
   */
  @Post('clinics')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.CLINIC_ADMIN)
  async createClinic(
    @Body() dto: CreateClinicDto,
  ): Promise<ApiResponse<Awaited<ReturnType<ClinicsService['createClinic']>>>> {
    const data = await this.clinicsService.createClinic(dto);
    return {
      success: true,
      message: 'Clinic branch registered successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * GET /api/clinics/:id
   * Public discovery endpoint: Retrieve Clinic details, schedule, and operating hours.
   */
  @Get('clinics/:id')
  async getClinic(
    @Param('id') id: string,
  ): Promise<ApiResponse<Awaited<ReturnType<ClinicsService['getClinic']>>>> {
    const data = await this.clinicsService.getClinic(id);
    return {
      success: true,
      message: 'Clinic retrieved successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  // =========================================================================
  // Holidays & Facility Closures
  // =========================================================================

  /**
   * POST /api/clinics/:id/holidays
   * Declare a facility closure / holiday.
   * Restricted to: SUPER_ADMIN, CLINIC_ADMIN.
   */
  @Post('clinics/:id/holidays')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.CLINIC_ADMIN)
  async createHoliday(
    @Param('id') id: string,
    @Body() dto: CreateClinicHolidayDto,
  ): Promise<ApiResponse<Awaited<ReturnType<ClinicsService['createHoliday']>>>> {
    const data = await this.clinicsService.createHoliday(id, dto);
    return {
      success: true,
      message: 'Facility holiday closure declared successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * GET /api/clinics/:id/holidays
   * Public endpoint: List upcoming holiday closures for a clinic.
   */
  @Get('clinics/:id/holidays')
  async getHolidays(
    @Param('id') id: string,
    @Query('from') from?: string,
  ): Promise<ApiResponse<Awaited<ReturnType<ClinicsService['getHolidays']>>>> {
    const data = await this.clinicsService.getHolidays(id, from);
    return {
      success: true,
      message: 'Clinic holidays retrieved successfully',
      data,
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * Highlights of this Controller
    Exact Routes from Specification:
    POST /api/organizations
    GET /api/organizations/:id
    POST /api/clinics
    GET /api/clinics/:id
    POST /api/clinics/:id/holidays
    GET /api/clinics/:id/holidays

    Precision RBAC Protection:
    POST /api/clinics requires CLINIC_ADMIN or SUPER_ADMIN.
    GET /api/clinics/:id has no guards because patient mobile apps and QR posters need to resolve clinic information publicly before the patient logs in.
    Type-Safe ApiResponse<T>: Wraps all payloads into the unified envelope with timestamps.
 * 
 * */
