import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { AuthService } from 'src/app/auth/auth.service';
import { switchMap } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class ClientService {
  /**
   * Backend has no Client/UpdateProfile route. Uses PUT /Users/{id} (UpdateUserRequest).
   * PUT replaces the whole user, so load the current user first and only overwrite
   * the profile fields — role, teamName, reportsTo, targets etc. are kept as-is.
   */
  updateProfile(userId: string, payload: any) {
    const url = `${environment.apiBaseUrl}/Users/${userId}`;
    return this.http.get<any>(url).pipe(
      switchMap(current => {
        const c = current || {};
        const body = {
          id: userId,
          firstName: payload.firstName ?? c.firstName ?? '',
          lastName: payload.lastName ?? c.lastName ?? '',
          email: payload.email ?? c.email ?? '',
          phone: payload.phone ?? c.phone ?? '',
          deskNumber: payload.deskNumber ?? c.deskNumber ?? null,
          whatsAppNumber: payload.whatsAppNumber ?? c.whatsAppNumber ?? null,
          role: c.role ?? '',
          reportsTo: c.reportsTo ?? null,
          teamName: c.teamName ?? null,
          targetAmount: c.targetAmount ?? null,
          discountAmount: c.discountAmount ?? null
        };
        return this.http.put(url, body);
      })
    );
  }

  /** Swagger: POST /Auth/change-password { oldPassword, newPassword } (requires login). */
  changePassword(oldPassword: string, newPassword: string) {
    return this.http.post(`${environment.apiBaseUrl}/Auth/change-password`, { oldPassword, newPassword });
  }

  // environment.apiBaseUrl should be: https://iconfilers.club/IconFilers/api
  private apiBase = environment.apiBaseUrl.replace(/\/+$/, '');

  constructor(
    private http: HttpClient,
    private auth: AuthService
  ) {}

  private authOptions() {
    const token = this.auth.getToken();
    return token
      ? { headers: new HttpHeaders({ Authorization: `Bearer ${token}` }) }
      : {};
  }

  // ✅ Correct URLs: /api/Dashboard/GetVerifiedDocumentsCount etc.

  getVerifiedDocumentsCount() {
    return this.http.get<any>(
      `${this.apiBase}/Dashboard/GetVerifiedDocumentsCount`,
      this.authOptions()
    );
  }

  getPendingDocumentsCount() {
    return this.http.get<any>(
      `${this.apiBase}/Dashboard/GetPendingDocumentsCount`,
      this.authOptions()
    );
  }

  getRejectedDocumentsCount() {
    return this.http.get<any>(
      `${this.apiBase}/Dashboard/GetRejectedDocumentsCount`,
      this.authOptions()
    );
  }
}
