import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth/services/auth';

export const authCheck: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();
  const redirect = router.createUrlTree(['/login']);

  if (!token) return redirect;

  try {
    const response = await fetch('http://localhost:3000/api/auth/me', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      auth.clearToken();
      return redirect;
    }

    return true;
  } catch (error) {
    console.error('Could not verify the user', error);
    return redirect;
  }
};
