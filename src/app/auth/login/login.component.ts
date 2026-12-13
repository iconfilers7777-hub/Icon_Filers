import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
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
    private authService: AuthService
  ) { }

ngOnInit(): void {
  const params = new URLSearchParams(window.location.search);

  const token = params.get('token');
  const userParam = params.get('user');

  // 🔍 CONSOLE RAW VALUES
  console.log('🔑 Token from URL:', token);
  console.log('👤 Encoded user from URL:', userParam);

  if (token && userParam) {
    // Save token
    sessionStorage.setItem('token', token);

    // Decode + parse user
    const user = JSON.parse(decodeURIComponent(userParam));

    // 🔍 CONSOLE PARSED USER
    console.log('✅ Parsed user object:', user);

    // Save user & role
    sessionStorage.setItem('user', JSON.stringify(user));
    // Same mapping as the normal login: backend "User" → 'team'
    const appRole = this.authService.toAppRole(user.role);
    sessionStorage.setItem('role', appRole);

    // 🔍 VERIFY STORAGE
    console.log(
      '📦 SessionStorage user:',
      JSON.parse(sessionStorage.getItem('user')!)
    );
    console.log(
      '📦 SessionStorage role:',
      sessionStorage.getItem('role')
    );

    // Clean URL
    window.history.replaceState({}, '', window.location.pathname);

    this.router.navigateByUrl(this.authService.homeUrl(appRole));
    return;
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
