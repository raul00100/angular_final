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
  protected deletingInterviewId = signal<number | null>(null);
  protected editingInterview = signal<Interview | null>(null);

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
    if (!this.isSaving() && this.deletingInterviewId() === null) {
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
      this.errorMessage.set(error instanceof Error ? error.message : 'Could not load interviews');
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
        `http://localhost:3000/api/application/${this.application.id}/interviews/post`,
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
      this.resetInterviewForm();
      await this.loadInterviews();
    } catch {
      this.errorMessage.set('Could not connect to the server');
    } finally {
      this.isSaving.set(false);
    }
  }

  async saveInterview(): Promise<void> {
    if (this.editingInterview()) {
      await this.updateInterview();
      return;
    }

    await this.createInterview();
  }

  startEdit(interview: Interview): void {
    if (this.isSaving() || this.deletingInterviewId() !== null) return;

    const scheduledAt = new Date(interview.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime())) {
      this.errorMessage.set('Could not edit interview: invalid scheduled date');
      return;
    }

    const localScheduledAt = new Date(
      scheduledAt.getTime() - scheduledAt.getTimezoneOffset() * 60_000,
    )
      .toISOString()
      .slice(0, 16);

    this.errorMessage.set('');
    this.successMessage.set('');
    this.editingInterview.set(interview);
    this.interviewForm.setValue({
      round: interview.round,
      scheduledAt: localScheduledAt,
      interviewerName: interview.interviewerName ?? '',
      outcome: interview.outcome,
      notes: interview.notes ?? '',
    });
  }

  cancelEdit(): void {
    if (this.isSaving()) return;

    this.editingInterview.set(null);
    this.resetInterviewForm();
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  private async updateInterview(): Promise<void> {
    const editingInterview = this.editingInterview();
    if (!editingInterview) return;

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
        `http://localhost:3000/api/application/${this.application.id}/interviews/${editingInterview.id}`,
        {
          method: 'PATCH',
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
        throw new Error(data.error);
      }

      this.interviews.update((interviews) =>
        interviews
          .map((interview) => (interview.id === editingInterview.id ? data.interview : interview))
          .sort(
            (left, right) =>
              new Date(left.scheduledAt).getTime() - new Date(right.scheduledAt).getTime(),
          ),
      );
      this.editingInterview.set(null);
      this.resetInterviewForm();
      this.successMessage.set('Interview updated');
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Could not update interview');
    } finally {
      this.isSaving.set(false);
    }
  }

  private resetInterviewForm(): void {
    this.interviewForm.reset({
      round: '',
      scheduledAt: '',
      interviewerName: '',
      outcome: 'Pending',
      notes: '',
    });
  }

  async deleteInterview(interviewId: number): Promise<void> {
    if (!Number.isSafeInteger(interviewId) || interviewId <= 0) {
      this.errorMessage.set('Invalid interview id');
      return;
    }

    if (this.deletingInterviewId() !== null) return;
    if (!window.confirm('Delete this interview? This cannot be undone.')) return;

    this.errorMessage.set('');
    this.successMessage.set('');
    this.deletingInterviewId.set(interviewId);

    try {
      const response = await fetch(
        `http://localhost:3000/api/application/${this.application.id}/interviews/${interviewId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${this.auth.token()}`,
          },
        },
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error);
      }

      this.interviews.update((interviews) =>
        interviews.filter((interview) => interview.id !== interviewId),
      );
      if (this.editingInterview()?.id === interviewId) {
        this.editingInterview.set(null);
        this.resetInterviewForm();
      }
      this.successMessage.set(data.message);
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Could not delete interview');
    } finally {
      this.deletingInterviewId.set(null);
    }
  }
}
