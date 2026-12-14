import { Component, Output, EventEmitter, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../auth/auth.service';

interface UserMenuLink {
  label: string;
  icon: string;
  path: string;
}

@Component({
  selector: 'app-topbar',
  templateUrl: './topbar.component.html',
  styleUrls: ['./topbar.component.scss']
})
export class TopbarComponent implements OnInit {
  @Output() menuClick = new EventEmitter<void>();

  username = '';   // first name shown in the bar
  fullName = '';
  email = '';
  initials = 'U';
  roleLabel = '';
  menuLinks: UserMenuLink[] = [];

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const user = this.authService.getUser();
    const role = this.authService.getRole();

    this.username = this.authService.getUserName() || 'User';
    this.fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || this.username;
    this.email = user?.email || '';
    this.initials =
      ((user?.firstName?.[0] || '') + (user?.lastName?.[0] || '')).toUpperCase() ||
      this.username[0]?.toUpperCase() || 'U';

    this.roleLabel = role === 'admin' ? 'Admin' : role === 'team' ? 'Team Member' : 'Client';

    // Links that exist for each role
    if (role === 'admin') {
      this.menuLinks = [
        { label: 'Dashboard', icon: 'dashboard', path: '/admin/dashboard' },
        { label: 'Settings', icon: 'settings', path: '/admin/settings' }
      ];
    } else if (role === 'team') {
      this.menuLinks = [
        { label: 'My Profile', icon: 'person', path: '/teams/profile' },
        { label: 'Settings', icon: 'settings', path: '/teams/settings' }
      ];
    } else {
      this.menuLinks = [
        { label: 'Profile & Settings', icon: 'manage_accounts', path: '/client/profile' }
      ];
    }
  }

  onMenuClick() {
    this.menuClick.emit();
  }

  go(path: string) {
    this.router.navigateByUrl(path);
  }

  logout() {
    this.authService.logout();
    // Full reload (not router.navigate) so in-memory state from root services
    // (selected client, cached teams, etc.) can't leak into the next user's session.
    window.location.replace('/login');
  }
}
