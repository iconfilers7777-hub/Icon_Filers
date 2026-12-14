import { Component } from '@angular/core';

/**
 * Admin dashboard shell: the tabs (Team KRA, Clients, Leads, Referrals) each load
 * their own data from the backend. The old mock DashboardService (random payments)
 * is no longer used.
 */
@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent {}
