import { Routes } from '@angular/router';
import { Signup } from './auth/signup/signup';
import { Login } from './auth/login/login';
import { Home } from './home/home';
import { authCheck } from './authCheck';

export const routes: Routes = [
  { path: 'signup', component: Signup },
  { path: 'login', component: Login },
  { path: 'home', component: Home, canActivate: [authCheck] },

  { path: '', redirectTo: 'login', pathMatch: 'full' },
];
