import { Routes } from '@angular/router';
import { unsavedChangesGuard } from './core/guards/unsaved-changes.guard';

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
      {
        path: 'submission',
        title: 'Submission - Agent Hub',
        loadComponent: () => import('./features/submissions/submission-programs').then((m) => m.SubmissionPrograms),
      },
    ],
  },
  // A program's submissions open as their own page, outside the home layout.
  {
    path: 'submission/:id',
    title: 'Program submissions - Agent Hub',
    loadComponent: () => import('./features/submissions/submissions').then((m) => m.Submissions),
  },
  // Program details open as their own page, outside the home layout.
  { path: 'skills/:id', pathMatch: 'full', redirectTo: 'skills/:id/match' },
  {
    path: 'skills/:id/:kind',
    title: 'Program skills - Agent Hub',
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./features/skills/program-detail').then((m) => m.ProgramDetail),
  },
  {
    path: '**',
    title: 'Not found - Agent Hub',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
  },
];
