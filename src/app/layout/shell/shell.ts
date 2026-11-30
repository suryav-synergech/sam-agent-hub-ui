import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TitleBar } from '../title-bar/title-bar';
import { Header } from '../header/header';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, Header, TitleBar],
  template: `
    <app-title-bar />
    <app-header />
    <main><router-outlet /></main>
  `,
  styles: `
    main { max-width: 96rem; margin: 0 auto; padding: 1.5rem; }
  `,
})
export class Shell {}
