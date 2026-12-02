import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { API_BASE_URL } from '../config/api.config';

/**
 * Sends the static API token on calls to sam-agent-hub-api.
 * Placeholder until Entra ID SSO is added; then this reads the user's access token instead.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = environment.apiToken;
  if (!token || !req.url.startsWith(API_BASE_URL)) return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
