import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export const apiBaseUrlInterceptor: HttpInterceptorFn = (req, next) => {
  const baseUrl = environment.apiUrl.trim().replace(/\/+$/, '');
  if (!baseUrl || !req.url.startsWith('/api')) {
    return next(req);
  }

  return next(
    req.clone({
      url: `${baseUrl}${req.url}`,
    }),
  );
};
