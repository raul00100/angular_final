import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../auth/services/auth';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-application-form',
  templateUrl: './application-form.html',
})
export class ApplicationForm {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  protected errorMessage = signal('');
  protected message = signal('');
  protected token = this.auth.token();

  applicationForm = this.fb.nonNullable.group({
    company: ['', Validators.required],
    role: ['', Validators.required],
    location: [''],
    salaryNote: [''],
    appliedDate: ['', Validators.required],
    link: [''],
    notes: [''],
  });

  async submit(): Promise<void> {
    this.errorMessage.set('');
    this.message.set('');

    if (this.applicationForm.invalid) {
      this.applicationForm.markAllAsTouched();
      return;
    }

    try {
      const response = await fetch('http://localhost:3000/api/application/add', {
        method: 'POST',
        headers: {
          'Content-type': 'application/json',
          Authorization: `Bearer ${this.token}`,
        },
        body: JSON.stringify(this.applicationForm.getRawValue()),
      });

      const data: { message: string } | { error: string } = await response.json();

      if ('error' in data) {
        this.errorMessage.set(data.error);
        return;
      }

      this.message.set(data.message);
    } catch {
      this.errorMessage.set('could not connect to the server. please try again.');
    }
  }
}
