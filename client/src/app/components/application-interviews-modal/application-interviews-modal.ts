import { DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../auth/services/auth';
import { Application } from '../../models/application';
import { Interview } from '../../models/interview';

@Component({
  imports: [DatePipe, ReactiveFormsModule],
  selector: 'app-application-interviews-modal',
  templateUrl: './application-interviews-modal.html',
})
export class ApplicationInterviewsModal implements OnInit {
  @Input({ required: true }) application!: Application;
  @Output() closed = new EventEmitter<void>();

  private fb = inject(FormBuilder);
  private auth = inject(AuthService);

  protected interviews = signal<Interview[]>([]);
  protected errorMessage = signal('');
  protected successMessage = signal('');
  protected isLoading = signal(false);
  protected isSaving = signal(false);

  protected interviewForm = this.fb.nonNullable.group({
    round: ['', Validators.required],
    scheduledAt: ['', Validators.required],
    interviewerName: [''],
    outcome: ['Pending', Validators.required],
    notes: [''],
  });

  ngOnInit(): void {
    void this.loadInterviews();
  }

  closeModal(): void {
    if (!this.isSaving()) {
      this.closed.emit();
    }
  }

  async loadInterviews(): Promise<void> {
    this.errorMessage.set('');
    this.isLoading.set(true);

    try {
      const response = await fetch(
        `http://localhost:3000/api/application/${this.application.id}/interviews`,
        {
          headers: {
            Authorization: `Bearer ${this.auth.token()}`,
          },
        },
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error);
      }

      this.interviews.set(data.interviews);
    } catch (error) {
      this.errorMessage.set(
        error instanceof Error ? error.message : 'Could not load interviews',
      );
    } finally {
      this.isLoading.set(false);
    }
  }

  async createInterview(): Promise<void> {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (this.interviewForm.invalid) {
      this.interviewForm.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    const formValue = this.interviewForm.getRawValue();

    try {
      const response = await fetch(
        `http://localhost:3000/api/application/${this.application.id}/interviews`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.auth.token()}`,
          },
          body: JSON.stringify({
            ...formValue,
            scheduledAt: new Date(formValue.scheduledAt).toISOString(),
          }),
        },
      );

      const data = await response.json();
      if (!response.ok) {
        this.errorMessage.set(data.error);
        return;
      }

      this.successMessage.set('Interview added');
      this.interviewForm.reset({
        round: '',
        scheduledAt: '',
        interviewerName: '',
        outcome: 'Pending',
        notes: '',
      });
      await this.loadInterviews();
    } catch {
      this.errorMessage.set('Could not connect to the server');
    } finally {
      this.isSaving.set(false);
    }
  }
}
