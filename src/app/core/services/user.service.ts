import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { User, UserFormValue } from '../models/user.model';

const initialUsers: User[] = [
  {
    id: 'user-1',
    name: 'Aarav Mehta',
    email: 'aarav.mehta@example.com',
    role: 'Admin'
  },
  {
    id: 'user-2',
    name: 'Neha Sharma',
    email: 'neha.sharma@example.com',
    role: 'Editor'
  },
  {
    id: 'user-3',
    name: 'Rohan Iyer',
    email: 'rohan.iyer@example.com',
    role: 'Viewer'
  },
  {
    id: 'user-4',
    name: 'Priya Nair',
    email: 'priya.nair@example.com',
    role: 'Editor'
  }
];

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private readonly usersSubject = new BehaviorSubject<User[]>(initialUsers);

  readonly users$ = this.usersSubject.asObservable();

  addUser(user: UserFormValue): void {
    this.usersSubject.next([
      ...this.usersSubject.value,
      {
        ...user,
        id: crypto.randomUUID()
      }
    ]);
  }

  updateUser(id: string, user: UserFormValue): void {
    const users = this.usersSubject.value.map(existingUser =>
      existingUser.id === id ? { ...existingUser, ...user } : existingUser
    );

    this.usersSubject.next(users);
  }

  deleteUser(id: string): void {
    this.usersSubject.next(this.usersSubject.value.filter(user => user.id !== id));
  }
}
