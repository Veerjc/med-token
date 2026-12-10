import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { PatientSearchComponent } from './patient-search.component';
import { DiscoveryService } from '@medical-proj/shared-data-access';

describe('PatientSearchComponent', () => {
  let fixture: ComponentFixture<PatientSearchComponent>;
  let component: PatientSearchComponent;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule, PatientSearchComponent],
      providers: [
        {
          provide: DiscoveryService,
          useValue: {
            search: () =>
              of({
                success: true,
                data: [
                  {
                    id: 'doc_01',
                    doctorQrSlug: 'apex-health-whitefield',
                    specialization: 'Cardiology',
                    experienceYears: 12,
                    consultationFee: 500,
                    user: { name: 'Dr. Sarah Jenkins, MD' },
                    clinic: { name: 'Apex Health Clinic', city: 'Whitefield' },
                  },
                  {
                    id: 'doc_02',
                    doctorQrSlug: 'sunshine-pediatrics-indiranagar',
                    specialization: 'Pediatrics',
                    experienceYears: 9,
                    consultationFee: 400,
                    user: { name: 'Dr. Rajesh Mehta, MD' },
                    clinic: { name: 'Sunshine Kids Clinic', city: 'Indiranagar' },
                  },
                  {
                    id: 'doc_03',
                    doctorQrSlug: 'city-care-koramangala',
                    specialization: 'General Medicine',
                    experienceYears: 15,
                    consultationFee: 300,
                    user: { name: 'Dr. Ananya Iyer, MD' },
                    clinic: { name: 'City Care Polyclinic', city: 'Koramangala' },
                  },
                ],
              }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PatientSearchComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('should initialize with doctors loaded from DiscoveryService', () => {
    expect(component.filteredDoctors().length).toBe(3);
  });

  it('should filter doctors by search query', () => {
    component.searchQuery.set('Sarah');
    fixture.detectChanges();

    const results = component.filteredDoctors();
    expect(results.length).toBe(1);
    expect(results[0].name).toContain('Sarah Jenkins');
  });

  it('should filter doctors by specialty chip selection', () => {
    component.toggleSpecialty('Pediatrics');
    fixture.detectChanges();

    const results = component.filteredDoctors();
    expect(results.length).toBe(1);
    expect(results[0].specialty).toBe('Pediatrics');
  });

  it('should filter for Live OPD only when live filter is active', () => {
    component.toggleLiveFilter();
    fixture.detectChanges();

    const results = component.filteredDoctors();
    expect(results.every(d => d.sessionStatus === 'OPD_STARTED')).toBe(true);
  });

  it('should navigate to /book/:slug when book button is clicked', () => {
    const navSpy = jest.spyOn(router, 'navigate').mockResolvedValue(true);
    component.bookDoctor('apex-health-whitefield');

    expect(navSpy).toHaveBeenCalledWith(['/book', 'apex-health-whitefield']);
  });
});
