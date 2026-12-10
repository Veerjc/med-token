import { inject, Injectable, PLATFORM_ID, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { UserDto, ApiResponse } from '@medical-proj/shared-models';

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  user: UserDto;
}

export interface OpenSessionPayload {
  doctorId: string;
  clinicId: string;
  date: string;
  sessionType: 'MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT';
  tokenCapacity?: number;
  bookingCutoffAt?: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router, { optional: true });
  private readonly apiUrl = '/api/auth';
  private expiryTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Current authenticated user signal
   */
  readonly currentUser = signal<UserDto | null>(null);

  /**
   * Current JWT access token signal
   */
  readonly accessToken = signal<string | null>(null);

  /**
   * Computed: Whether user is currently authenticated
   */
  readonly isAuthenticated = computed(() => !!this.accessToken());

  constructor() {
    this.hydrateFromStorage();
    if (isPlatformBrowser(this.platformId) && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          const token = this.accessToken();
          if (token && this.isTokenExpired(token)) {
            this.handleSessionExpired();
          }
        }
      });
    }
  }

  /**
   * Send OTP to patient or staff phone number
   */
  sendOtp(phone: string): Observable<ApiResponse<{ message: string; trackingId: string }>> {
    return this.http.post<ApiResponse<{ message: string; trackingId: string }>>(
      `${this.apiUrl}/send-otp`,
      { phone },
    );
  }

  /**
   * Verify OTP and establish user session
   */
  verifyOtp(phone: string, otp: string, forLogin = true): Observable<ApiResponse<AuthTokens>> {
    return this.http
      .post<ApiResponse<AuthTokens>>(`${this.apiUrl}/verify-otp`, { phone, otp, forLogin })
      .pipe(
        tap(res => {
          if (res.data && forLogin) {
            this.setSession(res.data.accessToken, res.data.user);
          }
        }),
      );
  }

  /**
   * Send OTP to email address
   */
  sendEmailOtp(
    email: string,
  ): Observable<ApiResponse<{ email: string; expiresInSeconds: number }>> {
    return this.http.post<ApiResponse<{ email: string; expiresInSeconds: number }>>(
      `${this.apiUrl}/send-email-otp`,
      { email },
    );
  }

  /**
   * Verify email OTP
   */
  verifyEmailOtp(
    email: string,
    otp: string,
  ): Observable<ApiResponse<{ email: string; verified: boolean }>> {
    return this.http.post<ApiResponse<{ email: string; verified: boolean }>>(
      `${this.apiUrl}/verify-email-otp`,
      { email, otp },
    );
  }

  /**
   * Create an Onboarding Partner (SUPER_ADMIN only)
   */
  createOnboardingPartner(payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Observable<
    ApiResponse<{
      id: string;
      userId: string;
      name: string;
      phone: string;
      email: string;
      referralCode: string;
    }>
  > {
    const token = this.accessToken();
    return this.http.post<
      ApiResponse<{
        id: string;
        userId: string;
        name: string;
        phone: string;
        email: string;
        referralCode: string;
      }>
    >('/api/organizations/partners', payload, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  }

  changePassword(newPassword: string, confirmPassword: string): Observable<ApiResponse<UserDto>> {
    return this.http
      .post<ApiResponse<UserDto>>(
        `${this.apiUrl}/change-password`,
        { newPassword, confirmPassword },
        { headers: this.authHeaders() },
      )
      .pipe(
        tap(res => {
          if (res.data) {
            const current = this.currentUser();
            const updated = { ...(current ?? {}), ...res.data, mustChangePassword: false };
            this.currentUser.set(updated);
            if (isPlatformBrowser(this.platformId)) {
              localStorage.setItem('med_user', JSON.stringify(updated));
            }
          }
        }),
      );
  }

  /**
   * Staff password login (Hospital Admins, Receptionists, Doctors)
   */
  login(email: string, password: string): Observable<ApiResponse<AuthTokens>> {
    return this.http
      .post<ApiResponse<AuthTokens>>(`${this.apiUrl}/login`, { email, password })
      .pipe(
        tap(res => {
          if (res.data) {
            this.setSession(res.data.accessToken, res.data.user);
          }
        }),
      );
  }

  /**
   * Check whether a phone number or email already exists in the database
   */
  checkAvailability(params: {
    phone?: string;
    email?: string;
    scope?: 'user' | 'doctor' | 'staff';
  }): Observable<ApiResponse<{ phoneExists: boolean; emailExists: boolean; scope: string }>> {
    const query = new URLSearchParams();
    if (params.phone) query.set('phone', params.phone);
    if (params.email) query.set('email', params.email);
    if (params.scope) query.set('scope', params.scope);
    return this.http.get<
      ApiResponse<{ phoneExists: boolean; emailExists: boolean; scope: string }>
    >(`${this.apiUrl}/check-availability?${query.toString()}`);
  }

  /**
   * Search existing organizations by brand name for onboarding typeahead
   */
  searchOrganizations(
    query: string,
  ): Observable<
    ApiResponse<Array<{ id: string; name: string; slug: string; displayType: string }>>
  > {
    const q = encodeURIComponent(query.trim());
    return this.http.get<
      ApiResponse<Array<{ id: string; name: string; slug: string; displayType: string }>>
    >(`/api/organizations/search?q=${q}`);
  }

  /**
   * Search active field partners by referral code or name for onboarding typeahead
   */
  searchPartners(
    query: string,
  ): Observable<ApiResponse<Array<{ id: string; name: string; referralCode: string }>>> {
    const q = encodeURIComponent(query.trim());
    return this.http.get<ApiResponse<Array<{ id: string; name: string; referralCode: string }>>>(
      `/api/organizations/partners/search?q=${q}`,
    );
  }

  /**
   * Fetch live multi-tenant master directory for Super Admin Console
   */
  getMasterDirectory(): Observable<
    ApiResponse<{
      organizations: Array<{
        id: string;
        name: string;
        model: 'SOLO_CLINIC' | 'POLYCLINIC' | 'HOSPITAL';
        slug: string;
        onboardingPersonId: string;
        adminName: string;
        adminPhone: string;
        adminEmail: string;
        clinicsCount: number;
        doctorsCount: number;
        status: 'ACTIVE' | 'PENDING';
      }>;
      clinics: Array<{
        id: string;
        orgId: string;
        orgName: string;
        name: string;
        slug: string;
        city: string;
        address: string;
        doctorsCount: number;
        staffCount: number;
      }>;
      doctors: Array<{
        id: string;
        name: string;
        specialty: string;
        room: string;
        clinicName: string;
        phone: string;
        email: string;
        consultationFee: number;
        feeType: 'PRESET' | 'CUSTOM';
        status: 'OPD_ACTIVE' | 'BREAK' | 'ROUNDS';
      }>;
      patients: Array<{
        id: string;
        name: string;
        phone: string;
        lastToken: number;
        clinicName: string;
        doctorName: string;
        walletBalance: number;
        status: 'SERVING' | 'WAITING' | 'COMPLETED';
      }>;
      staff: Array<{
        id: string;
        name: string;
        phone: string;
        email: string;
        clinicName: string;
        desk: string;
        shift: string;
        tokensIssued: number;
      }>;
      partners?: Array<{
        id: string;
        userId: string;
        name: string;
        phone: string;
        email: string;
        referralCode: string;
        commissionPercent: number;
        isActive: boolean;
      }>;
    }>
  > {
    return this.http.get<ApiResponse<any>>('/api/organizations/directory/all');
  }

  private authHeaders(): Record<string, string> {
    const token = this.accessToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  createOrganization(payload: Record<string, unknown>): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>('/api/organizations', payload, {
      headers: this.authHeaders(),
    });
  }

  updateOrganization(id: string, payload: Record<string, unknown>): Observable<ApiResponse<any>> {
    return this.http.patch<ApiResponse<any>>(`/api/organizations/${id}`, payload, {
      headers: this.authHeaders(),
    });
  }

  deleteOrganization(id: string): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`/api/organizations/${id}`, {
      headers: this.authHeaders(),
    });
  }

  createClinic(payload: Record<string, unknown>): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>('/api/clinics', payload, {
      headers: this.authHeaders(),
    });
  }

  updateClinic(id: string, payload: Record<string, unknown>): Observable<ApiResponse<any>> {
    return this.http.patch<ApiResponse<any>>(`/api/clinics/${id}`, payload, {
      headers: this.authHeaders(),
    });
  }

  deleteClinic(id: string): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`/api/clinics/${id}`, {
      headers: this.authHeaders(),
    });
  }

  createDirectoryDoctor(payload: Record<string, unknown>): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>('/api/doctors', payload, {
      headers: this.authHeaders(),
    });
  }

  updateDirectoryDoctor(
    id: string,
    payload: Record<string, unknown>,
  ): Observable<ApiResponse<any>> {
    return this.http.patch<ApiResponse<any>>(`/api/doctors/${id}`, payload, {
      headers: this.authHeaders(),
    });
  }

  deleteDirectoryDoctor(id: string): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`/api/doctors/${id}`, {
      headers: this.authHeaders(),
    });
  }

  createUser(payload: Record<string, unknown>): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>('/api/users', payload, {
      headers: this.authHeaders(),
    });
  }

  updateUser(id: string, payload: Record<string, unknown>): Observable<ApiResponse<any>> {
    return this.http.patch<ApiResponse<any>>(`/api/users/${id}`, payload, {
      headers: this.authHeaders(),
    });
  }

  deleteUser(id: string): Observable<ApiResponse<Record<string, unknown>>> {
    return this.http.delete<ApiResponse<Record<string, unknown>>>(`/api/users/${id}`, {
      headers: this.authHeaders(),
    });
  }

  openSession(payload: OpenSessionPayload): Observable<ApiResponse<Record<string, unknown>>> {
    return this.http.post<ApiResponse<Record<string, unknown>>>('/api/sessions/open', payload, {
      headers: this.authHeaders(),
    });
  }

  generateDailySessions(
    clinicId: string,
    date?: string,
  ): Observable<ApiResponse<Record<string, unknown>>> {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    return this.http.post<ApiResponse<Record<string, unknown>>>(
      `/api/sessions/generate-daily/${clinicId}${qs}`,
      {},
      { headers: this.authHeaders() },
    );
  }

  getActiveSessions(
    params: {
      clinicId?: string;
      doctorId?: string;
      date?: string;
    } = {},
  ): Observable<ApiResponse<Array<Record<string, unknown>>>> {
    const search = new URLSearchParams();
    if (params.clinicId) search.set('clinicId', params.clinicId);
    if (params.doctorId) search.set('doctorId', params.doctorId);
    if (params.date) search.set('date', params.date);
    const qs = search.toString();
    return this.http.get<ApiResponse<Array<Record<string, unknown>>>>(
      `/api/sessions/active${qs ? `?${qs}` : ''}`,
    );
  }

  /**
   * Fetch current authenticated profile
   */
  getMe(): Observable<ApiResponse<UserDto>> {
    return this.http.get<ApiResponse<UserDto>>(`${this.apiUrl}/me`).pipe(
      tap(res => {
        if (res.data) {
          this.currentUser.set(res.data);
        }
      }),
    );
  }

  /**
   * Clear session and log out
   */
  logout(): void {
    this.clearExpiryTimer();
    this.accessToken.set(null);
    this.currentUser.set(null);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('med_access_token');
      localStorage.removeItem('med_user');
    }
  }

  /**
   * Auto-logout when the JWT has expired and redirect to login
   */
  handleSessionExpired(): void {
    this.logout();
    if (this.router && !this.router.url.startsWith('/login')) {
      void this.router.navigate(['/login']);
    }
  }

  /**
   * Check whether a JWT token is expired based on its `exp` claim
   */
  isTokenExpired(token: string | null | undefined): boolean {
    const expMs = this.getTokenExpirationMs(token);
    if (expMs === null) {
      return false;
    }
    return Date.now() >= expMs;
  }

  /**
   * Set active session in memory and localStorage
   */
  private setSession(token: string, user: UserDto): void {
    this.clearExpiryTimer();
    this.accessToken.set(token);
    this.currentUser.set(user);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('med_access_token', token);
      localStorage.setItem('med_user', JSON.stringify(user));
    }
    this.scheduleTokenExpiry(token);
  }

  /**
   * Hydrate existing session from localStorage on startup
   */
  private hydrateFromStorage(): void {
    if (isPlatformBrowser(this.platformId)) {
      const token = localStorage.getItem('med_access_token');
      const userStr = localStorage.getItem('med_user');
      if (token && userStr) {
        if (this.isTokenExpired(token)) {
          this.logout();
          return;
        }
        try {
          this.accessToken.set(token);
          this.currentUser.set(JSON.parse(userStr));
          this.scheduleTokenExpiry(token);
        } catch {
          this.logout();
        }
      }
    }
  }

  private clearExpiryTimer(): void {
    if (this.expiryTimer !== null) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
  }

  private scheduleTokenExpiry(token: string): void {
    this.clearExpiryTimer();
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const expMs = this.getTokenExpirationMs(token);
    if (expMs === null) {
      return;
    }
    const remainingMs = expMs - Date.now();
    if (remainingMs <= 0) {
      this.handleSessionExpired();
      return;
    }
    const maxTimeoutMs = 2_147_483_647;
    if (remainingMs > maxTimeoutMs) {
      this.expiryTimer = setTimeout(() => this.scheduleTokenExpiry(token), maxTimeoutMs);
    } else {
      this.expiryTimer = setTimeout(() => this.handleSessionExpired(), remainingMs);
    }
  }

  private getTokenExpirationMs(token: string | null | undefined): number | null {
    if (!token) {
      return null;
    }
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const payload = JSON.parse(atob(padded)) as { exp?: unknown };
      if (typeof payload?.exp === 'number') {
        return payload.exp * 1000;
      }
      return null;
    } catch {
      return null;
    }
  }
}
