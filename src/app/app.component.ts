import { Component } from '@angular/core';
import { UserDashboardComponent } from './features/user-dashboard/user-dashboard.component';

@Component({
  selector: 'app-root',
  imports: [UserDashboardComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
}
