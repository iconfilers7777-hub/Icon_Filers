import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from 'src/app/auth/auth.service';

/**
 * Protects the logged-in areas.
 * - No token → /login
 * - Route has data.role and the user's role differs → the user's own dashboard
 */
export const authGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const handOff = route.queryParams?.['token'] && route.queryParams?.['user'];
  if (!auth.getToken() || handOff) {
    // Keep ?token=&user= from the website login hand-off so LoginComponent can store them
    return router.createUrlTree(['/login'], { queryParams: route.queryParams });
  }

  const requiredRole = route.data?.['role'];
  const role = auth.getRole();

  // Unknown/missing role (e.g. stale session) → log in again instead of looping
  if (!role || !['admin', 'team', 'client'].includes(role)) {
    auth.logout();
    return router.createUrlTree(['/login']);
  }

  if (requiredRole && role !== requiredRole) {
    return router.parseUrl(auth.homeUrl(role));
  }

  return true;
};
