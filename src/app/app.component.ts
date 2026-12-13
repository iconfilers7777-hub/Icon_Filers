import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent {
  title = 'icon-tax-frontend';

  // Website login hand-off (?token=&user=) is handled by authGuard → LoginComponent,
  // which maps the backend role ("Admin"/"User"/"Client") to the app role.
}
