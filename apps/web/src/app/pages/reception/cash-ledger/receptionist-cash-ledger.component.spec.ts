import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ReceptionistCashLedgerComponent } from './receptionist-cash-ledger.component';

describe('ReceptionistCashLedgerComponent', () => {
  let component: ReceptionistCashLedgerComponent;
  let fixture: ComponentFixture<ReceptionistCashLedgerComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReceptionistCashLedgerComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ReceptionistCashLedgerComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('should create the cash ledger component', () => {
    expect(component).toBeTruthy();
  });

  it('should calculate gross revenue, cash drawer total, and UPI totals for Today', () => {
    // Today default: 2 CASH (500 + 500 = 1000), 1 UPI (500) -> Gross 1500
    expect(component.totalTokens()).toBe(3);
    expect(component.totalCashInDrawer()).toBe(1000);
    expect(component.totalDigitalUpi()).toBe(500);
    expect(component.grossRevenue()).toBe(1500);
  });

  it('should switch date preset to YESTERDAY and recalculate totals', () => {
    component.selectDatePreset('YESTERDAY');
    expect(component.datePreset()).toBe('YESTERDAY');
    expect(component.totalTokens()).toBe(2);
    expect(component.totalCashInDrawer()).toBe(500);
    expect(component.totalDigitalUpi()).toBe(500);
  });

  it('should calculate cash variance correctly', () => {
    expect(component.cashVariance()).toBe(0);

    component.countedCashInput.set(950);
    expect(component.cashVariance()).toBe(-50);
  });

  it('should close shift and lock drawer', () => {
    expect(component.isShiftClosed()).toBe(false);
    component.closeShiftAndLock();
    expect(component.isShiftClosed()).toBe(true);
    expect(component.zReportGenerated()).toBe(true);
  });

  it('should navigate back to roster board', () => {
    component.goToRoster();
    expect(router.navigate).toHaveBeenCalledWith(['/reception/roster']);
  });
});
