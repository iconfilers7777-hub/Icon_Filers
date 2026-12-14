import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from 'src/environment/environment';
import { AuthService } from 'src/app/auth/auth.service';
import { Kpi, asList, statusKpis, toKpis } from 'src/app/core/utils/dashboard-kpis';

/**
 * Team member dashboard:
 *  - GET Dashboard/me/dashboard            → summary KPIs (any numeric fields)
 *  - GET ClientAssignment/assigned/{userId} → assigned clients, counted by status
 */
@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  userName = '';
  kpis: Kpi[] = [];
  recent: { name: string; email: string; phone: string; status: string; assignedAt: string }[] = [];
  loading = true;
  error = '';

  private api = environment.apiBaseUrl;

  constructor(private http: HttpClient, private auth: AuthService) {}

  ngOnInit(): void {
    const user = this.auth.getUser();
    this.userName = user?.firstName || user?.email || 'there';
    const userId = user?.id ? String(user.id) : '';

    forkJoin({
      summary: this.http.get<any>(`${this.api}/Dashboard/me/dashboard`).pipe(catchError(() => of(null))),
      assigned: userId
        ? this.http.get<any>(`${this.api}/ClientAssignment/assigned/${userId}`).pipe(catchError(() => of(null)))
        : of(null),
    }).subscribe(({ summary, assigned }) => {
      const rows = asList(assigned).map((a: any) => ({
        ...a,
        status: typeof a.status === 'number' ? `Status ${a.status}` : a.status
      }));
      const assignedKpis: Kpi[] = assigned === null ? [] : [
        { key: 'assigned', label: 'Assigned Clients', value: rows.length, icon: 'assignment_ind' },
        ...statusKpis(rows),
      ];
      const fromSummary = toKpis(summary);
      const seen = new Set(fromSummary.map(k => k.label.toLowerCase()));
      this.kpis = [...fromSummary, ...assignedKpis.filter(k => !seen.has(k.label.toLowerCase()))];

      this.recent = [...rows]
        .sort((a, b) => String(b.assignedAt || '').localeCompare(String(a.assignedAt || '')))
        .slice(0, 5)
        .map(a => ({
          name: a.clientName || '—',
          email: a.clientEmail || '',
          phone: a.clientPhone || '',
          status: a.status || '—',
          assignedAt: a.assignedAt || ''
        }));

      if (summary === null && assigned === null) {
        this.error = 'Could not load your dashboard. Please refresh or log in again.';
      }
      this.loading = false;
    });
  }
}
