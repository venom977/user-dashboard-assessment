import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  ElementRef,
  inject,
  OnDestroy,
  ViewChild,
  ViewContainerRef
} from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { BehaviorSubject, Subject, combineLatest, map, take, takeUntil } from 'rxjs';
import { User, UserFormValue, UserRole } from '../../core/models/user.model';
import { UserService } from '../../core/services/user.service';

type ChartInstance = import('chart.js/auto').Chart;
type ChartConstructor = typeof import('chart.js/auto').default;
type RoleCounts = Record<UserRole, number>;

const roles: UserRole[] = ['Admin', 'Editor', 'Viewer'];

@Component({
  selector: 'app-user-dashboard',
  standalone: true,
  imports: [AsyncPipe],
  templateUrl: './user-dashboard.component.html',
  styleUrl: './user-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserDashboardComponent implements AfterViewInit, OnDestroy {
  @ViewChild('roleChart') private readonly roleChart?: ElementRef<HTMLCanvasElement>;
  @ViewChild('modalHost', { read: ViewContainerRef }) private readonly modalHost?: ViewContainerRef;

  private readonly userService = inject(UserService);

  readonly roles = roles;
  readonly searchText$ = new BehaviorSubject('');
  readonly selectedRole$ = new BehaviorSubject<UserRole | 'All'>('All');
  readonly users$ = this.userService.users$;
  readonly roleCounts$ = this.users$.pipe(map(users => this.getRoleCounts(users)));
  readonly totalUsers$ = this.users$.pipe(map(users => users.length));

  readonly filteredUsers$ = combineLatest([
    this.users$,
    this.searchText$,
    this.selectedRole$
  ]).pipe(
    map(([users, searchText, selectedRole]) => this.filterUsers(users, searchText, selectedRole))
  );

  private readonly destroy$ = new Subject<void>();
  private chart?: ChartInstance;
  private Chart?: ChartConstructor;
  private formRef?: ComponentRef<unknown>;

  ngAfterViewInit(): void {
    this.users$.pipe(takeUntil(this.destroy$)).subscribe(users => {
      void this.renderChart(users);
    });
  }

  async openUserForm(userToEdit: User | null = null): Promise<void> {
    if (!this.modalHost || this.formRef) {
      return;
    }

    const { UserFormComponent } = await import('../user-form/user-form.component');
    const formRef = this.modalHost.createComponent(UserFormComponent);

    formRef.instance.user = userToEdit;

    formRef.instance.submitted.pipe(take(1), takeUntil(this.destroy$)).subscribe((user: UserFormValue) => {
      if (userToEdit) {
        this.userService.updateUser(userToEdit.id, user);
      } else {
        this.userService.addUser(user);
      }

      this.closeUserForm();
    });

    formRef.instance.cancelled.pipe(take(1), takeUntil(this.destroy$)).subscribe(() => {
      this.closeUserForm();
    });

    this.formRef = formRef;
  }

  updateSearchText(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchText$.next(value);
  }

  updateRoleFilter(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as UserRole | 'All';
    this.selectedRole$.next(value);
  }

  trackUser(index: number, user: User): string {
    return user.id;
  }

  roleClass(role: UserRole): string {
    return `role-pill role-pill--${role.toLowerCase()}`;
  }

  deleteUser(user: User): void {
    this.userService.deleteUser(user.id);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.searchText$.complete();
    this.selectedRole$.complete();
    this.chart?.destroy();
    this.formRef?.destroy();
  }

  private async renderChart(users: User[]): Promise<void> {
    const canvas = this.roleChart?.nativeElement;

    if (!canvas) {
      return;
    }

    if (!this.Chart) {
      const chartModule = await import('chart.js/auto');
      this.Chart = chartModule.default;
    }

    const roleCounts = this.getRoleCounts(users);
    const data = roles.map(role => roleCounts[role]);

    if (this.chart) {
      this.chart.data.datasets[0].data = data;
      this.chart.update();
      return;
    }

    this.chart = new this.Chart(canvas, {
      type: 'pie',
      data: {
        labels: roles,
        datasets: [
          {
            data,
            backgroundColor: ['#1c4980', '#5f7489', '#383838'],
            borderColor: '#ffffff',
            borderWidth: 2
          }
        ]
      },
      options: {
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom'
          }
        }
      }
    });
  }

  private filterUsers(users: User[], searchText: string, selectedRole: UserRole | 'All'): User[] {
    const normalizedSearch = searchText.trim().toLowerCase();

    return users.filter(user => {
      const matchesRole = selectedRole === 'All' || user.role === selectedRole;
      const matchesSearch =
        !normalizedSearch ||
        user.name.toLowerCase().includes(normalizedSearch) ||
        user.email.toLowerCase().includes(normalizedSearch);

      return matchesRole && matchesSearch;
    });
  }

  private getRoleCounts(users: User[]): RoleCounts {
    return users.reduce(
      (counts, user) => ({
        ...counts,
        [user.role]: counts[user.role] + 1
      }),
      { Admin: 0, Editor: 0, Viewer: 0 }
    );
  }

  private closeUserForm(): void {
    this.formRef?.destroy();
    this.formRef = undefined;
    this.modalHost?.clear();
  }
}
