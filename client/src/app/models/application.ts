export interface Application {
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
