import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'skills' },
      {
        path: 'skills',
        title: 'Skills - Agent Hub',
        loadComponent: () => import('./features/skills/skills').then((m) => m.Skills),
      },
      { path: 'skills/:id', pathMatch: 'full', redirectTo: 'skills/:id/match' },
      {
        path: 'skills/:id/:kind',
        title: 'Program skills - Agent Hub',
        loadComponent: () => import('./features/skills/program-detail').then((m) => m.ProgramDetail),
      },
      {
        path: 'agents',
        title: 'Agents - Agent Hub',
        data: { folder: 'agents' },
        loadComponent: () => import('./features/library/library').then((m) => m.Library),
      },
    ],
  },
  {
    path: '**',
    title: 'Not found - Agent Hub',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
  },
];
