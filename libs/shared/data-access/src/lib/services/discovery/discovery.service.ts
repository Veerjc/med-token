import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '@medical-proj/shared-models';

export interface SearchDiscoveryParams {
  query?: string;
  city?: string;
  specialization?: string;
  clinicId?: string;
}

@Injectable({
  providedIn: 'root',
})
export class DiscoveryService {
  private readonly http = inject(HttpClient);
  private readonly discoveryUrl = '/api/discovery';
  private readonly doctorsUrl = '/api/doctors';

  /**
   * Resolves a physical clinic entrance poster QR scan (e.g. 'apex-health-whitefield')
   */
  resolveClinicQr(slug: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.discoveryUrl}/clinics/${slug}`);
  }

  /**
   * Multi-criteria patient search across doctors, specialties, clinics, and cities
   */
  search(params: SearchDiscoveryParams = {}): Observable<ApiResponse<any>> {
    let httpParams = new HttpParams();

    if (params.query) httpParams = httpParams.set('query', params.query.trim());
    if (params.city) httpParams = httpParams.set('city', params.city.trim());
    if (params.specialization)
      httpParams = httpParams.set('specialization', params.specialization.trim());
    if (params.clinicId) httpParams = httpParams.set('clinicId', params.clinicId.trim());

    return this.http.get<ApiResponse<any>>(`${this.discoveryUrl}/search`, {
      params: httpParams,
    });
  }

  /**
   * Resolves a doctor's personal door QR standee (e.g. 'dr-sarah-jenkins')
   */
  getDoctorBySlug(slug: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.doctorsUrl}/slug/${slug}`);
  }

  /**
   * Retrieves doctor profile by UUID
   */
  getDoctorById(id: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.doctorsUrl}/${id}`);
  }
}
