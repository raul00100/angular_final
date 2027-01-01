import { Routes } from '@angular/router';
import { Signup } from './auth/signup/signup';
import { Login } from './auth/login/login';
import { Home } from './home/home';
import { authCheck } from './authCheck';
import { ApplicationForm } from './components/application-form/application-form';
import { ApplicationList } from './components/application-list/application-list';

export const routes: Routes = [
  { path: 'signup', component: Signup },
  { path: 'login', component: Login },
  {
    path: 'home',
    component: Home,
    canActivate: [authCheck],
    children: [
      { path: 'form', component: ApplicationForm },
      { path: 'list', component: ApplicationList },
      { path: '', redirectTo: 'list', pathMatch: 'full' },
    ],
  },

  { path: '', redirectTo: 'login', pathMatch: 'full' },
];
