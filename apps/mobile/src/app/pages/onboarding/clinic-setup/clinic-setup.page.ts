import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent } from '@ionic/angular';
import { AuthService } from '@medical-proj/shared-data-access';

@Component({
  selector: 'app-mobile-clinic-setup',
  standalone: true,
  imports: [CommonModule, IonContent],
  templateUrl: './clinic-setup.page.html',
  styleUrl: './clinic-setup.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileClinicSetupPage implements OnInit {
  private readonly auth = inject(AuthService);
  readonly clinics = signal<Array<{ id: string; name: string; city: string }>>([]);

  ngOnInit(): void {
    this.auth.getMasterDirectory().subscribe({
      next: res => {
        this.clinics.set(
          ((res.data?.clinics ?? []) as Array<Record<string, unknown>>).map(c => ({
            id: String(c['id'] || ''),
            name: String(c['name'] || ''),
            city: String(c['city'] || ''),
          })),
        );
      },
    });
  }
}
