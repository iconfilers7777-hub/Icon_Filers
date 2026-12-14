import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { Kpi, asList, statusKpis } from 'src/app/core/utils/dashboard-kpis';

/** Lead KPIs computed from GET /Clients/Get-uploaded-clients. */
@Component({
  selector: 'app-dashboard-leads',
  templateUrl: './dashboard-leads.component.html',
  styleUrls: ['./dashboard-leads.component.scss']
})
export class DashboardLeadsComponent implements OnInit {
  stats: (Kpi & { color: string; meta: string })[] = [];
  recentLeads: { name: string; email: string; status: string; team: string }[] = [];
  leadCols = ['name', 'email', 'status', 'team'];
  loading = true;
  error = '';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/Clients/Get-uploaded-clients`).subscribe({
      next: res => {
        const rows = asList(res);
        const total: Kpi = { key: 'total', label: 'Total Leads', value: rows.length, icon: 'person_search' };
        this.stats = [total, ...statusKpis(rows)].map((k, i) => ({
          ...k,
          color: i % 2 ? 'accent' : 'primary',
          meta: i === 0 ? 'All uploaded leads' : `${rows.length ? Math.round((+k.value / rows.length) * 100) : 0}% of leads`
        }));
        this.recentLeads = rows.slice(-5).reverse().map((r: any) => ({
          name: r.name ?? '',
          email: r.email ?? '',
          status: r.status ?? '—',
          team: r.assignedUserName ?? r.team ?? 'Unassigned'
        }));
        this.loading = false;
      },
      error: err => {
        console.error('[DashboardLeads] load failed', err);
        this.error = 'Could not load leads.';
        this.loading = false;
      }
    });
  }
}
