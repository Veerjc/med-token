import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { AuthService, TokensService } from '@medical-proj/shared-data-access';
import { MobileDoctorQueuePage } from './queue.page';

describe('MobileDoctorQueuePage', () => {
  let component: MobileDoctorQueuePage;
  let fixture: ComponentFixture<MobileDoctorQueuePage>;
  let callSpy: jest.Mock;

  beforeEach(async () => {
    callSpy = jest.fn().mockReturnValue(of({ success: true }));

    await TestBed.configureTestingModule({
      imports: [MobileDoctorQueuePage],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => 's1' } } } },
        {
          provide: AuthService,
          useValue: { currentUser: () => null, getActiveSessions: () => of({ data: [] }) },
        },
        {
          provide: TokensService,
          useValue: {
            getSessionTokens: () =>
              of({ data: [{ id: 't1', tokenNumber: 1, patientName: 'Asha', status: 'BOOKED' }] }),
            callQueueToken: callSpy,
            completeQueueCheckup: jest.fn().mockReturnValue(of({ success: true })),
            holdQueueToken: jest.fn().mockReturnValue(of({ success: true })),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MobileDoctorQueuePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should call next waiting token via TokensService', () => {
    component.callNext();
    expect(callSpy).toHaveBeenCalledWith('s1', 1);
  });
});
