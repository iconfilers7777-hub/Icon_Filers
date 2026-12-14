import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import Chart from 'chart.js/auto';
import { environment } from 'src/environment/environment';
import { Kpi, asCount, findSeries, toKpis } from 'src/app/core/utils/dashboard-kpis';

@Component({
  selector: 'app-team-kra',
  templateUrl: './team-kra.component.html',
  styleUrls: ['./team-kra.component.scss']
})
export class TeamKraComponent implements OnInit, OnDestroy {
  @ViewChild('paymentsChart') paymentsChartRef?: ElementRef<HTMLCanvasElement>;
  chart?: Chart;

  kpis: Kpi[] = [];
  loading = true;
  error = '';
  hasSeries = false;

  private api = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    const safe = (url: string) => this.http.get<any>(`${this.api}/${url}`).pipe(catchError(() => of(null)));

    forkJoin({
      summary: safe('Dashboard/admin/dashboard'),
      total: safe('Dashboard/GetDocumentsCount'),
      verified: safe('Dashboard/GetVerifiedDocumentsCount'),
      pending: safe('Dashboard/GetPendingDocumentsCount'),
      rejected: safe('Dashboard/GetRejectedDocumentsCount'),
    }).subscribe(({ summary, total, verified, pending, rejected }) => {
      const fromSummary = toKpis(summary);
      const docs: Kpi[] = [
        { key: 'docsTotal', label: 'Total Documents', value: asCount(total), icon: 'description' },
        { key: 'docsVerified', label: 'Verified Documents', value: asCount(verified), icon: 'task_alt' },
        { key: 'docsPending', label: 'Pending Documents', value: asCount(pending), icon: 'hourglass_top' },
        { key: 'docsRejected', label: 'Rejected Documents', value: asCount(rejected), icon: 'cancel' },
      ];
      // don't repeat document counts the summary already returns
      const seen = new Set(fromSummary.map(k => k.label.toLowerCase()));
      this.kpis = [...fromSummary, ...docs.filter(d => !seen.has(d.label.toLowerCase()))];

      if (summary === null && [total, verified, pending, rejected].every(x => x === null)) {
        this.error = 'Could not load dashboard data. Please refresh or log in again.';
      }
      this.loading = false;

      const series = findSeries(summary);
      this.hasSeries = !!series;
      if (series) setTimeout(() => this.drawChart(series.labels, series.values));
    });
  }

  private drawChart(labels: string[], values: number[]): void {
    const ctx = this.paymentsChartRef?.nativeElement.getContext('2d');
    if (!ctx) return;
    this.chart?.destroy();
    this.chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Payments',
          data: values,
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79,70,229,0.1)',
          fill: true,
          tension: 0.3,
          pointRadius: 3
        }]
      },
      options: { responsive: true, plugins: { legend: { display: false } } }
    });
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }
}
