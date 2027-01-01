import { DatePipe } from '@angular/common';
import { Component, inject, signal, OnInit } from '@angular/core';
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
  imports: [DatePipe],
  selector: 'app-application-list',
  templateUrl: './application-list.html',
})
export class ApplicationList implements OnInit {
  private auth = inject(AuthService);
  protected applications = signal<Application[]>([]);
  protected errorMessage = signal('');

  ngOnInit(): void {
    void this.handleFetch();
  }

  private async handleFetch(): Promise<void> {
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
    } catch {
      this.errorMessage.set('could not connect to the server');
    }
  }
}
