export interface Interview {
  id: number;
  round: string;
  scheduledAt: string;
  interviewerName: string | null;
  outcome: string;
  notes: string | null;
  createdAt: string;
  applicationId: number;
}
