import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { Kpi, asList, statusKpis } from 'src/app/core/utils/dashboard-kpis';

/** Client KPIs computed from GET /Clients (ClientDto: status, assignedTo). */
@Component({
  selector: 'app-dashboard-clients',
  templateUrl: './dashboard-clients.component.html',
  styleUrls: ['./dashboard-clients.component.scss']
})
export class DashboardClientsComponent implements OnInit {
  stats: (Kpi & { color: string })[] = [];
  loading = true;
  error = '';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/Clients`, { params: { page: 1, pageSize: 1000 } }).subscribe({
      next: res => {
        const rows = asList(res);
        const total = typeof res?.total === 'number' ? res.total : (typeof res?.totalCount === 'number' ? res.totalCount : rows.length);
        const assigned = rows.filter(r => !!r.assignedTo).length;
        const base: Kpi[] = [
          { key: 'total', label: 'Total Clients', value: total, icon: 'groups' },
          { key: 'assigned', label: 'Assigned', value: assigned, icon: 'assignment_ind' },
          { key: 'unassigned', label: 'Unassigned', value: rows.length - assigned, icon: 'person_off' },
        ];
        this.stats = [...base, ...statusKpis(rows)].map((k, i) => ({ ...k, color: i % 2 ? 'accent' : 'primary' }));
        this.loading = false;
      },
      error: err => {
        console.error('[DashboardClients] load failed', err);
        this.error = 'Could not load clients.';
        this.loading = false;
      }
    });
  }
}
