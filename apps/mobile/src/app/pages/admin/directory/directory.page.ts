import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent } from '@ionic/angular';
import { AuthService } from '@medical-proj/shared-data-access';

type MobileDirTab =
  'ORGANIZATIONS' | 'CLINICS' | 'DOCTORS' | 'PATIENTS' | 'STAFF' | 'PARTNERS' | 'TREE';

@Component({
  selector: 'app-mobile-super-admin-directory',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent],
  templateUrl: './directory.page.html',
  styleUrl: './directory.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileSuperAdminDirectoryPage implements OnInit {
  private readonly auth = inject(AuthService);

  readonly tabs: Array<{ key: MobileDirTab; label: string }> = [
    { key: 'ORGANIZATIONS', label: 'Organizations' },
    { key: 'CLINICS', label: 'Clinics' },
    { key: 'DOCTORS', label: 'Doctors' },
    { key: 'PATIENTS', label: 'Patients' },
    { key: 'STAFF', label: 'Staff' },
    { key: 'PARTNERS', label: 'Partners' },
    { key: 'TREE', label: 'Tree' },
  ];

  readonly activeTab = signal<MobileDirTab>('ORGANIZATIONS');
  readonly search = signal('');
  readonly inspected = signal<Record<string, unknown> | null>(null);

  readonly orgs = signal<Array<Record<string, unknown>>>([]);
  readonly clinics = signal<Array<Record<string, unknown>>>([]);
  readonly doctors = signal<Array<Record<string, unknown>>>([]);
  readonly patients = signal<Array<Record<string, unknown>>>([]);
  readonly staff = signal<Array<Record<string, unknown>>>([]);
  readonly partners = signal<Array<Record<string, unknown>>>([]);

  readonly currentItems = computed(() => {
    const q = this.search().trim().toLowerCase();
    const map: Record<MobileDirTab, Array<Record<string, unknown>>> = {
      ORGANIZATIONS: this.orgs(),
      CLINICS: this.clinics(),
      DOCTORS: this.doctors(),
      PATIENTS: this.patients(),
      STAFF: this.staff(),
      PARTNERS: this.partners(),
      TREE: this.orgs(),
    };
    const list = map[this.activeTab()] ?? [];
    if (!q) return list;
    return list.filter(i => JSON.stringify(i).toLowerCase().includes(q));
  });

  ngOnInit(): void {
    this.auth.getMasterDirectory().subscribe({
      next: res => {
        const d = res.data;
        if (!d) return;
        this.orgs.set(d.organizations ?? []);
        this.clinics.set(d.clinics ?? []);
        this.doctors.set(d.doctors ?? []);
        this.patients.set(d.patients ?? []);
        this.staff.set(d.staff ?? []);
        this.partners.set(d.partners ?? []);
      },
    });
  }
}
