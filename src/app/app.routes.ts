import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./home').then(m => m.Home) },
  { path: ':owner/:repo', loadComponent: () => import('./details').then(m => m.Details) },
];
