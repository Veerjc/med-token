import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent } from '@ionic/angular';

@Component({
  selector: 'app-mobile-reception-cash-ledger',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent],
  templateUrl: './cash-ledger.page.html',
  styleUrl: './cash-ledger.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileReceptionCashLedgerPage {
  readonly datePreset = signal<'TODAY' | 'YESTERDAY' | 'CUSTOM'>('TODAY');
  readonly customDate = signal('');
  readonly tokenCount = signal(0);
  readonly cashTotal = signal(0);
  readonly upiTotal = signal(0);
}
