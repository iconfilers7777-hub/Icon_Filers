import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../auth.service';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit {
  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  hidePassword = true;
  errorMessage = '';
  isLoading = false;   // 👈 loader flag

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService
  ) { }

ngOnInit(): void {
  // Website login hand-off. Preferred: /login#token=...&user=... (fragment is never sent to
  // servers/Referer). Also accepted: ?token=&user= (older website builds; the route guard
  // forwards these here when the website redirects straight to a dashboard).
  // Read the RAW hash: Angular's snapshot.fragment is already decodeURIComponent'd,
  // which would break values containing & = % (e.g. in names/emails).
  const frag = new URLSearchParams((window.location.hash || '').replace(/^#/, ''));
  const query = this.route.snapshot.queryParamMap;
  const token = frag.get('token') || query.get('token');
  const userParam = frag.get('user') || query.get('user');

  if (token && userParam) {
    let user: any = null;
    try {
      user = JSON.parse(userParam);
    } catch {
      try { user = JSON.parse(decodeURIComponent(userParam)); } catch { user = null; }
    }

    if (user) {
      sessionStorage.setItem('token', token);
      sessionStorage.setItem('user', JSON.stringify(user));
      // Same mapping as the normal login: "Admin" → admin, "User" → team, "Client" → client
      const appRole = this.authService.toAppRole(user.role);
      sessionStorage.setItem('role', appRole);

      // replaceUrl removes the token from the address bar / history
      this.router.navigateByUrl(this.authService.homeUrl(appRole), { replaceUrl: true });
      return;
    }
    this.errorMessage = 'Login link is invalid. Please log in again.';
  }

  // Already logged in → go straight to the user's dashboard
  if (this.authService.getToken() && this.authService.getRole()) {
    this.router.navigateByUrl(this.authService.homeUrl(this.authService.getRole()));
  }
}




  



  login() {
    if (this.loginForm.invalid || this.isLoading) return;

    const { email, password } = this.loginForm.value;
    this.errorMessage = '';
    this.isLoading = true;

    this.authService
      .login(email!, password!)
      .pipe(finalize(() => (this.isLoading = false)))
      .subscribe({
        next: (res) => {
          if (!res?.token || !res?.user) {
            this.errorMessage = 'Invalid login response';
            return;
          }
          // Save token & user
          sessionStorage.setItem('token', res.token);
          sessionStorage.setItem('user', JSON.stringify(res.user));
          // sessionStorage.setItem('role', appRole);


          // 🔹 Backend roles → frontend roles ("Admin" → admin, "User" → team, "Client"/other → client)
          const appRole = this.authService.toAppRole(res.user.role);
          sessionStorage.setItem('role', appRole);

          // 🔹 Redirect by *normalized* role
          this.router.navigateByUrl(this.authService.homeUrl(appRole));
        },
        error: (err) => {
          this.errorMessage = err.error?.message || 'Login failed';
        }
      });
  }

}
