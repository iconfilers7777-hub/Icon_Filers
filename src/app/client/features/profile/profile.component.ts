import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { AuthService } from 'src/app/auth/auth.service';
import { ClientService } from 'src/app/client/services/client.service';
import { MatSnackBar } from '@angular/material/snack-bar';

/** Profile & Settings (client) — profile details + change password on one page. */
@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {

  profileForm!: FormGroup;
  passwordForm!: FormGroup;
  loading = false;
  pwLoading = false;
  hideOld = true;
  hideNew = true;

  fullName = 'User';
  roleLabel = 'Client Portal';
  email = '';
  initials = 'U';

  userId: string | null = null;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private clientService: ClientService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.buildForms();
    this.loadFromsessionStorage();
  }

  private buildForms(): void {
    this.profileForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName: [''],
      email: ['', [Validators.required, Validators.email]],
      phone: [''],
      whatsAppNumber: [''],
      deskNumber: ['']   // kept (not shown to clients) so the value is preserved on save
    });

    this.passwordForm = this.fb.group(
      {
        oldPassword: ['', Validators.required],
        newPassword: ['', [Validators.required, Validators.minLength(6)]],
        confirmPassword: ['', Validators.required]
      },
      { validators: (g: AbstractControl): ValidationErrors | null =>
          g.get('newPassword')?.value === g.get('confirmPassword')?.value ? null : { mismatch: true } }
    );
  }

  /** read user from sessionStorage (AuthService.getUser uses sessionStorage) */
  private loadFromsessionStorage(): void {
    const user = this.auth.getUser?.() || this.safeGetUserFromsessionStorage();
    if (!user) return;

    this.userId = user.id || null;
    this.setHeader(user);

    const storedRole = (sessionStorage.getItem('role') || '').toLowerCase();
    this.roleLabel =
      storedRole === 'admin' ? 'Admin Console' :
      storedRole === 'team'  ? 'Team Console'  :
                               'Client Portal';

    this.profileForm.patchValue({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
      phone: user.phone || user.mobile || '',
      whatsAppNumber: user.whatsAppNumber || '',
      deskNumber: user.deskNumber || ''
    });
  }

  private setHeader(user: any): void {
    this.fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'User';
    this.email = user.email || '';
    this.initials =
      ((user.firstName?.[0] || '') + (user.lastName?.[0] || '')).toUpperCase() ||
      this.fullName[0].toUpperCase();
  }

  private safeGetUserFromsessionStorage(): any | null {
    try {
      const raw = sessionStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  private toast(message: string, error = false): void {
    this.snackBar.open(message, 'OK', {
      duration: 3000,
      panelClass: error ? ['banner-error'] : [],
      horizontalPosition: 'center',
      verticalPosition: 'top'
    });
  }

  resetProfile(): void {
    this.profileForm.markAsPristine();
    this.loadFromsessionStorage();
  }

  saveProfile(): void {
    if (this.profileForm.invalid || !this.userId) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const payload = this.profileForm.value;
    this.loading = true;

    this.clientService.updateProfile(this.userId, payload).subscribe({
      next: () => {
        this.loading = false;
        this.toast('Profile updated successfully');

        // also update sessionStorage so topbar/sidebar show fresh name
        const existing = this.safeGetUserFromsessionStorage() || {};
        const updated = { ...existing, ...payload };
        sessionStorage.setItem('user', JSON.stringify(updated));
        this.setHeader(updated);
        this.profileForm.markAsPristine();
      },
      error: (err) => {
        console.error('Profile update failed', err);
        this.loading = false;
        this.toast('Failed to update profile', true);
      }
    });
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    const { oldPassword, newPassword } = this.passwordForm.value;
    this.pwLoading = true;

    this.clientService.changePassword(oldPassword, newPassword).subscribe({
      next: () => {
        this.pwLoading = false;
        this.passwordForm.reset();
        this.toast('Password changed successfully');
      },
      error: (err) => {
        this.pwLoading = false;
        this.toast(err?.error?.message || 'Failed to change password. Check your current password.', true);
      }
    });
  }
}
