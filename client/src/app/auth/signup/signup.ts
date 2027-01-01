import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../services/auth';
import { RouterLink, Router } from '@angular/router';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-signup',
  templateUrl: './signup.html',
})
export class Signup {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  protected errorMessage = signal('');

  signupForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  async handleSignup(): Promise<void> {
    this.errorMessage.set('');

    if (this.signupForm.invalid) {
      this.signupForm.markAllAsTouched();
      return;
    }

    try {
      const response = await fetch('http://localhost:3000/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-type': 'application/json',
        },
        body: JSON.stringify(this.signupForm.getRawValue()),
      });

      if (!response.ok) {
        this.errorMessage.set('failed to sign up');
      }

      const data: { token: string } = await response.json();
      this.auth.setToken(data.token);
      await this.router.navigateByUrl('/home');
    } catch (error) {
      this.errorMessage.set('could not connect. something went wrong');
    }
  }
}
