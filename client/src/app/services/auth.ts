import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthSevise {
  readonly token = signal<string | null>(null);

  setToken(token: string) {
    this.token.set(token);
  }

  clearToken(): void {
    this.token.set(null);
  }
}
