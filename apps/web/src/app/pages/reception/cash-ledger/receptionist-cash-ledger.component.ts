import { Component, ChangeDetectionStrategy, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ColDef } from 'ag-grid-community';
import { MedDataGridComponent } from '../../../shared/components/data-grid/data-grid.component';

export interface DoctorCollectionSummary {
  doctorId: string;
  doctorName: string;
  department: string;
  roomNumber: string;
  tokenCount: number;
  cashAmount: number;
  upiAmount: number;
  totalAmount: number;
}

export type DateFilterPreset = 'TODAY' | 'YESTERDAY' | 'DATE';

export interface TransactionAuditItem {
  tokenNumber: number;
  patientName: string;
  doctorName: string;
  paymentMode: 'CASH' | 'UPI' | 'CARD';
  amount: number;
  time: string;
  dateIso: string;
  shift: 'MORNING' | 'EVENING';
  receiptId: string;
}

@Component({
  selector: 'med-receptionist-cash-ledger',
  standalone: true,
  imports: [CommonModule, FormsModule, MedDataGridComponent],
  templateUrl: './receptionist-cash-ledger.component.html',
  styleUrl: './receptionist-cash-ledger.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReceptionistCashLedgerComponent {
  readonly statementColumnDefs: ColDef[] = [
    { field: 'tokenNumber', headerName: 'Token #', width: 110, valueFormatter: p => `#${p.value}` },
    { field: 'patientName', headerName: 'Patient Name', minWidth: 160 },
    { field: 'doctorName', headerName: 'Doctor', minWidth: 160 },
    {
      field: 'paymentMode',
      headerName: 'Payment Mode',
      width: 140,
      valueFormatter: p => (p.value === 'CASH' ? '💵 Cash' : '📱 UPI QR'),
    },
    {
      field: 'amount',
      headerName: 'Amount',
      width: 130,
      valueFormatter: p => `₹${Number(p.value ?? 0).toFixed(2)}`,
    },
    {
      field: 'dateIso',
      headerName: 'Date / Shift',
      minWidth: 180,
      valueFormatter: p =>
        `${p.data?.dateIso ?? ''} • ${p.data?.shift ?? ''} (${p.data?.time ?? ''})`,
    },
  ];
  private readonly router = inject(Router);

  readonly clinicName = 'City Heart & Multispecialty Clinic';
  readonly deskName = 'Front Desk Cashier #01';

  private readonly todayIso = new Date().toISOString().slice(0, 10);
  private readonly yesterdayIso = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

  readonly datePreset = signal<DateFilterPreset>('TODAY');
  readonly selectedDate = signal<string>(this.todayIso);

  readonly activeDateLabel = computed(() => {
    const preset = this.datePreset();
    if (preset === 'TODAY') return `Today (${this.todayIso})`;
    if (preset === 'YESTERDAY') return `Yesterday (${this.yesterdayIso})`;
    return this.selectedDate();
  });

  readonly activeTargetIso = computed(() => {
    const preset = this.datePreset();
    if (preset === 'TODAY') return this.todayIso;
    if (preset === 'YESTERDAY') return this.yesterdayIso;
    return this.selectedDate();
  });

  // All Transactions (populated from backend / POS ledger)
  readonly allTransactions = signal<TransactionAuditItem[]>([
    {
      tokenNumber: 14,
      patientName: 'Rajesh Kumar',
      doctorName: 'Dr. Sarah Jenkins',
      paymentMode: 'CASH',
      amount: 500,
      time: '11:42 AM',
      dateIso: this.todayIso,
      shift: 'MORNING',
      receiptId: 'RCP-1042',
    },
    {
      tokenNumber: 13,
      patientName: 'Sunita More',
      doctorName: 'Dr. Sarah Jenkins',
      paymentMode: 'UPI',
      amount: 500,
      time: '11:28 AM',
      dateIso: this.todayIso,
      shift: 'MORNING',
      receiptId: 'RCP-1041',
    },
    {
      tokenNumber: 8,
      patientName: 'Aarav Patel',
      doctorName: 'Dr. Rajesh Mehta',
      paymentMode: 'CASH',
      amount: 500,
      time: '11:15 AM',
      dateIso: this.todayIso,
      shift: 'MORNING',
      receiptId: 'RCP-1040',
    },
    {
      tokenNumber: 12,
      patientName: 'Amit Patil',
      doctorName: 'Dr. Sarah Jenkins',
      paymentMode: 'CASH',
      amount: 500,
      time: '06:10 PM',
      dateIso: this.yesterdayIso,
      shift: 'EVENING',
      receiptId: 'RCP-1039',
    },
    {
      tokenNumber: 7,
      patientName: 'Vihaan Deshmukh',
      doctorName: 'Dr. Rajesh Mehta',
      paymentMode: 'UPI',
      amount: 500,
      time: '05:48 PM',
      dateIso: this.yesterdayIso,
      shift: 'EVENING',
      receiptId: 'RCP-1038',
    },
  ]);

  readonly transactions = computed(() => {
    const target = this.activeTargetIso();
    return this.allTransactions().filter(tx => tx.dateIso === target);
  });

  // Doctor-Wise Summaries computed dynamically for selected date
  readonly doctorSummaries = computed<DoctorCollectionSummary[]>(() => {
    const map = new Map<string, DoctorCollectionSummary>();
    for (const tx of this.transactions()) {
      const existing = map.get(tx.doctorName) ?? {
        doctorId: tx.doctorName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        doctorName: tx.doctorName,
        department: 'OPD',
        roomNumber: 'OPD',
        tokenCount: 0,
        cashAmount: 0,
        upiAmount: 0,
        totalAmount: 0,
      };
      existing.tokenCount += 1;
      if (tx.paymentMode === 'CASH') existing.cashAmount += tx.amount;
      else existing.upiAmount += tx.amount;
      existing.totalAmount += tx.amount;
      map.set(tx.doctorName, existing);
    }
    return Array.from(map.values());
  });

  // Financial Computations
  readonly totalTokens = computed(() => this.transactions().length);

  readonly totalCashInDrawer = computed(() => {
    return this.transactions()
      .filter(tx => tx.paymentMode === 'CASH')
      .reduce((sum, tx) => sum + tx.amount, 0);
  });

  readonly totalDigitalUpi = computed(() => {
    return this.transactions()
      .filter(tx => tx.paymentMode !== 'CASH')
      .reduce((sum, tx) => sum + tx.amount, 0);
  });

  readonly grossRevenue = computed(() => {
    return this.totalCashInDrawer() + this.totalDigitalUpi();
  });

  // Shift Closeout
  readonly countedCashInput = signal<number>(1000);
  readonly isShiftClosed = signal<boolean>(false);
  readonly zReportGenerated = signal<boolean>(false);

  readonly cashVariance = computed(() => {
    return this.countedCashInput() - this.totalCashInDrawer();
  });

  selectDatePreset(preset: DateFilterPreset): void {
    this.datePreset.set(preset);
    if (preset === 'TODAY') this.selectedDate.set(this.todayIso);
    if (preset === 'YESTERDAY') this.selectedDate.set(this.yesterdayIso);
  }

  onCustomDateChange(dateStr: string): void {
    if (!dateStr) return;
    this.selectedDate.set(dateStr);
    this.datePreset.set('DATE');
  }

  downloadStatementPdf(): void {
    const lines: string[] = [
      `${this.clinicName} - Cash Ledger Statement`,
      `Date: ${this.activeDateLabel()}`,
      `Total Tokens: ${this.totalTokens()} | Gross: INR ${this.grossRevenue()} | Cash: INR ${this.totalCashInDrawer()} | UPI: INR ${this.totalDigitalUpi()}`,
      '------------------------------------------------------------------------',
      'Receipt | Token | Patient | Doctor | Mode | Amount | Time | Shift',
      ...this.transactions().map(
        tx =>
          `${tx.receiptId} | #${tx.tokenNumber} | ${tx.patientName} | ${tx.doctorName} | ${tx.paymentMode} | INR ${tx.amount} | ${tx.time} | ${tx.shift}`,
      ),
    ];

    const pdfBlob = this.buildSimplePdf(lines);
    const url = URL.createObjectURL(pdfBlob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `cash-ledger-${this.activeTargetIso()}.pdf`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private buildSimplePdf(lines: string[]): Blob {
    const escaped = lines.map(l =>
      l.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'),
    );
    const textOps = escaped
      .map((line, i) => `${i === 0 ? '40 760 Td' : '0 -16 Td'} (${line}) Tj`)
      .join('\n');
    const streamContent = `BT\n/F1 10 Tf\n${textOps}\nET`;
    const objs = [
      '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
      '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
      '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
      `4 0 obj << /Length ${streamContent.length} >> stream\n${streamContent}\nendstream endobj`,
      '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    ];
    let pdf = '%PDF-1.4\n';
    const offsets: number[] = [0];
    for (const obj of objs) {
      offsets.push(pdf.length);
      pdf += obj + '\n';
    }
    const xrefPos = pdf.length;
    pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objs.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
    return new Blob([pdf], { type: 'application/pdf' });
  }

  reprintReceipt(receiptId: string): void {
    alert(`Printing duplicate receipt for ${receiptId} on 80mm front desk printer...`);
  }

  closeShiftAndLock(): void {
    this.isShiftClosed.set(true);
    this.zReportGenerated.set(true);
  }

  printZReport(): void {
    alert('Dispatched 80mm Z-Report closeout slip to thermal receipt printer.');
  }

  goToRoster(): void {
    this.router.navigate(['/reception/roster']);
  }
}
