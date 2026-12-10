import { Component, inject, OnInit } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { ThemeService } from '@medical-proj/shared-ui';
import { MobileNavComponent } from './shared/components/mobile-nav/mobile-nav.component';
import { NativeBridgeService } from './core/services/native-bridge.service';

@Component({
  selector: 'app-root',
  imports: [IonApp, IonRouterOutlet, MobileNavComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  protected title = 'mobile';
  readonly theme = inject(ThemeService);
  private readonly nativeBridge = inject(NativeBridgeService);

  ngOnInit(): void {
    this.nativeBridge.init();
  }
}
