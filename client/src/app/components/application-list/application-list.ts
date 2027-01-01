import { DatePipe } from '@angular/common';
import { Component, inject, signal, OnInit } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTrash2 } from '@ng-icons/lucide';
import { AuthService } from '../../auth/services/auth';

interface Application {
  id: number;
  company: string;
  role: string;
  location: string | null;
  status: string;
  salaryNote: string | null;
  appliedDate: string;
  link: string | null;
  notes: string | null;
  createdAt: string;
}

@Component({
  imports: [DatePipe, NgIcon],
  providers: [provideIcons({ lucideTrash2 })],
  selector: 'app-application-list',
  templateUrl: './application-list.html',
})
export class ApplicationList implements OnInit {
  protected auth = inject(AuthService);

  protected deletingId = signal<number | null>(null);
  protected applications = signal<Application[]>([]);
  protected errorMessage = signal('');
  protected message = signal('');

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

  async handleDelete(applicationId: number): Promise<void> {
    if (!Number.isSafeInteger(applicationId) || applicationId <= 0) {
      throw new Error('Invalid application id');
    }

    try {
      const response = await fetch('http://localhost:3000/api/application/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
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
    }
  }
}
