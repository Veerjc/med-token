import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from '@medical-proj/shared-ui';
import { HeaderNavComponent } from './shared/components/header-nav/header-nav.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderNavComponent],
  template: `<med-header-nav></med-header-nav><router-outlet></router-outlet>`,
})
export class App {
  protected title = 'web';
  readonly theme = inject(ThemeService);
}
