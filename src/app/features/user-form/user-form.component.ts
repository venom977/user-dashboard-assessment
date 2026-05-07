import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { User, UserFormValue, UserRole } from '../../core/models/user.model';

@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './user-form.component.html',
  styleUrl: './user-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserFormComponent {
  @Input() set user(user: User | null) {
    this.editingUser = user;

    if (user) {
      this.form.patchValue({
        name: user.name,
        email: user.email,
        role: user.role
      });
    }
  }

  @Output() submitted = new EventEmitter<UserFormValue>();
  @Output() cancelled = new EventEmitter<void>();

  private readonly fb = inject(FormBuilder);

  readonly roles: UserRole[] = ['Admin', 'Editor', 'Viewer'];
  editingUser: User | null = null;

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    role: ['', Validators.required]
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();

    this.submitted.emit({
      name: value.name.trim(),
      email: value.email.trim(),
      role: value.role as UserRole
    });
  }

  cancel(): void {
    this.cancelled.emit();
  }

  hasError(controlName: 'name' | 'email' | 'role', errorName: string): boolean {
    const control = this.form.controls[controlName];
    return control.hasError(errorName) && (control.dirty || control.touched);
  }
}
