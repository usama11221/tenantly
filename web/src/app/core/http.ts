import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Session } from './session';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const s = inject(Session);
  const t = s.token();
  const r = t ? req.clone({ setHeaders: { Authorization: `Bearer ${t}` } }) : req;
  return next(r).pipe(
    catchError((e: HttpErrorResponse) => {
      if (e.status === 401 && t) s.logout();
      return throwError(() => e);
    }),
  );
};

export const errorText = (e: unknown) => {
  const err = e as HttpErrorResponse;
  if (err?.status === 0) return 'Cannot reach the server. It may be waking up, try again in a few seconds.';
  const m = err?.error?.message;
  return Array.isArray(m) ? m.join('. ') : m || 'Something went wrong.';
};
