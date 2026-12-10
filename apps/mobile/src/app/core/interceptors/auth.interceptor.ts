import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '@medical-proj/shared-data-access';
import { catchError, throwError } from 'rxjs';

const AUTH_EXEMPT_PATHS = [
  '/api/auth/login',
  '/api/auth/verify-otp',
  '/api/auth/send-otp',
  '/api/auth/verify-email-otp',
  '/api/auth/send-email-otp',
];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.accessToken();

  if (token && authService.isTokenExpired(token)) {
    authService.handleSessionExpired();
    return throwError(() => new HttpErrorResponse({ status: 401, statusText: 'JWT expired' }));
  }

  const authReq =
    !token || req.headers.has('Authorization')
      ? req
      : req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        });

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !AUTH_EXEMPT_PATHS.some(path => req.url.includes(path))
      ) {
        authService.handleSessionExpired();
      }
      return throwError(() => error);
    }),
  );
};
