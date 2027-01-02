import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../auth/services/auth';
import { Application } from '../../models/application';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-application-edit-modal',
  templateUrl: './application-edit-modal.html',
})
export class ApplicationEditModal {
  @Input({ required: true }) application!: Application;
  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<string>();

  private fb = inject(FormBuilder);
  private auth = inject(AuthService);

  protected errorMessage = signal('');
  protected isSaving = signal(false);

  protected editForm = this.fb.nonNullable.group({
    company: ['', Validators.required],
    role: ['', Validators.required],
    location: [''],
    status: ['', Validators.required],
    salaryNote: [''],
    appliedDate: ['', Validators.required],
    link: [''],
    notes: [''],
  });

  ngOnInit(): void {
    this.editForm.reset({
      company: this.application.company,
      role: this.application.role,
      location: this.application.location ?? '',
      status: this.application.status,
      salaryNote: this.application.salaryNote ?? '',
      appliedDate: this.application.appliedDate.slice(0, 10),
      link: this.application.link ?? '',
      notes: this.application.notes ?? '',
    });
  }

  closeModal(): void {
    if (!this.isSaving()) {
      this.closed.emit();
    }
  }

  async save(): Promise<void> {
    this.errorMessage.set('');
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);

    try {
      const response = await fetch('http://localhost:3000/api/application/edit', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.auth.token()}`,
        },
        body: JSON.stringify({
          id: this.application.id,
          ...this.editForm.getRawValue(),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        this.errorMessage.set(data.error);
        return;
      }

      this.saved.emit(data.message);
    } catch {
      this.errorMessage.set('Could not connect to the server');
    } finally {
      this.isSaving.set(false);
    }
  }
}
