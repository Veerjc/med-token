import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent } from '@ionic/angular';

@Component({
  selector: 'app-mobile-onboarding-register',
  standalone: true,
  imports: [CommonModule, IonContent],
  templateUrl: './register.page.html',
  styleUrl: './register.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileOnboardingRegisterPage {
  readonly step = signal(1);
}
