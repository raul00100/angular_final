import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth/services/auth';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-home',
  templateUrl: './home.html',
  host: { class: 'block min-h-screen w-full' },
})
export class Home {
  private auth = inject(AuthService);
  private router = inject(Router);

  protected isSigningOut = signal(false);
  protected signOutError = signal('');

  async signOut(): Promise<void> {
    this.signOutError.set('');
    this.isSigningOut.set(true);

    try {
      const response = await fetch('http://localhost:3000/api/auth/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.auth.token()}`,
        },
      });

      const data = await response.json();
      if (!response.ok && response.status !== 401) {
        throw new Error(data.error);
      }

      this.auth.clearToken();
      await this.router.navigateByUrl('/login');
    } catch (error) {
      this.signOutError.set(
        error instanceof Error ? error.message : 'Could not sign out',
      );
    } finally {
      this.isSigningOut.set(false);
    }
  }
}
