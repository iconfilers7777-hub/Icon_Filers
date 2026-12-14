import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ProfileComponent } from './features/profile/profile.component';
import { ClientDocumentsComponent } from './features/client-documents/client-documents.component';

const routes: Routes = [
   { path: '', redirectTo: 'dashboard', pathMatch: 'full' },   // /client → /client/dashboard
  { path: 'dashboard', component: DashboardComponent },       // /client/dashboard
  { path: 'documents', component: ClientDocumentsComponent },
  {path:'profile', component:ProfileComponent },
  { path: 'settings', redirectTo: 'profile', pathMatch: 'full' },   // Profile & Settings are one page
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ClientRoutingModule { }
