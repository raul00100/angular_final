import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePencil, lucideTrash2 } from '@ng-icons/lucide';
import { AuthService } from '../../auth/services/auth';
import { ApplicationInterviewsModal } from '../application-interviews-modal/application-interviews-modal';
import { ApplicationEditModal } from '../application-edit-modal/application-edit-modal';
import { Application } from '../../models/application';

@Component({
  imports: [DatePipe, NgIcon, ApplicationEditModal, ApplicationInterviewsModal],
  providers: [provideIcons({ lucidePencil, lucideTrash2 })],
  selector: 'app-application-list',
  templateUrl: './application-list.html',
})
export class ApplicationList implements OnInit {
  protected auth = inject(AuthService);

  protected deletingId = signal<number | null>(null);
  protected loadingApplicationId = signal<number | null>(null);
  protected applications = signal<Application[]>([]);
  protected searchTerm = signal('');
  protected filteredApplications = computed(() => {
    const query = this.searchTerm().trim().toLocaleLowerCase();
    if (!query) return this.applications();

    return this.applications().filter((application) =>
      `${application.company} ${application.role}`.toLocaleLowerCase().includes(query),
    );
  });
  protected errorMessage = signal('');
  protected message = signal('');
  protected editingApplication = signal<Application | null>(null);
  protected interviewsApplication = signal<Application | null>(null);

  ngOnInit(): void {
    void this.handleFetch();
  }

  async handleFetch(): Promise<void> {
    this.errorMessage.set('');

    try {
      const response = await fetch('http://localhost:3000/api/application/get', {
        headers: {
          Authorization: `Bearer ${this.auth.token()}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        this.errorMessage.set(data.error);
        return;
      }

      this.applications.set(data.application);
    } catch (error) {
      this.errorMessage.set(
        error instanceof Error ? error.message : 'Could not fetch the applications',
      );
    }
  }

  protected updateSearch(event: Event): void {
    const input = event.target;
    if (input instanceof HTMLInputElement) {
      this.searchTerm.set(input.value);
    }
  }

  async handleDelete(applicationId: number): Promise<void> {
    if (!Number.isSafeInteger(applicationId) || applicationId <= 0) {
      throw new Error('Invalid application id');
    }

    if (!window.confirm('Delete this application? This cannot be undone.')) {
      return;
    }

    this.errorMessage.set('');
    this.message.set('');
    this.deletingId.set(applicationId);

    try {
      const response = await fetch('http://localhost:3000/api/application/delete', {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${this.auth.token()}`,
        },
        body: JSON.stringify({ id: applicationId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error);
      }

      this.applications.update((applications) =>
        applications.filter((application) => application.id !== applicationId),
      );
      this.message.set(data.message);
    } catch (error) {
      this.errorMessage.set(
        error instanceof Error ? error.message : 'Could not delete application',
      );
    } finally {
      this.deletingId.set(null);
    }
  }

  protected async openEditModal(application: Application): Promise<void> {
    if (this.loadingApplicationId() !== null) return;

    this.errorMessage.set('');
    this.message.set('');
    this.loadingApplicationId.set(application.id);

    try {
      const response = await fetch(
        `http://localhost:3000/api/application/${application.id}`,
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

      this.editingApplication.set(data.application);
    } catch (error) {
      this.errorMessage.set(
        error instanceof Error ? error.message : 'Could not load application',
      );
    } finally {
      this.loadingApplicationId.set(null);
    }
  }

  protected closeEditModal(): void {
    this.editingApplication.set(null);
  }

  protected openInterviews(application: Application): void {
    this.errorMessage.set('');
    this.message.set('');
    this.interviewsApplication.set(application);
  }

  protected closeInterviews(): void {
    this.interviewsApplication.set(null);
  }

  protected async handleEditSaved(message: string): Promise<void> {
    this.editingApplication.set(null);
    this.message.set(message);
    await this.handleFetch();
  }
}
