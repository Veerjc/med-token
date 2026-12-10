import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '@medical-proj/shared-models';

export interface BookTokenPayload {
  sessionId: string;
  patientPhone: string;
  patientName: string;
  patientAge?: number;
  patientGender?: 'MALE' | 'FEMALE' | 'OTHER';
}

export interface CounterBookTokenPayload extends BookTokenPayload {
  paymentMode: 'CASH' | 'UPI_QR' | 'CARD';
  vitals?: {
    bpSystolic?: number;
    bpDiastolic?: number;
    pulse?: number;
    weightKg?: number;
    tempFahrenheit?: number;
    spo2?: number;
  };
}

export interface CancelTokenPayload {
  reason?: string;
}

export interface PatientBookingItem {
  id: string;
  universalTrackingId: string;
  tokenNumber: number;
  patientName?: string;
  status: string;
  doctorName: string;
  specialty: string;
  clinicName: string;
  clinicCity: string;
  sessionId: string;
  sessionType: string;
  sessionDate: string;
  currentServingTokenNumber: number;
  peopleAhead: number;
  createdAt: string;
  checkupStartedAt?: string | null;
}

export interface PatientBookingsResponse {
  upcoming: PatientBookingItem[];
  past: PatientBookingItem[];
}

@Injectable({
  providedIn: 'root',
})
export class TokensService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/tokens';

  /**
   * 1. Online 3-Tap Patient Booking (Screen P1)
   */
  bookToken(payload: BookTokenPayload): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.baseUrl}/book`, payload);
  }

  /**
   * 2. Receptionist Counter Fast Booking (Screen R2)
   */
  counterBookToken(payload: CounterBookTokenPayload): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.baseUrl}/counter-book`, payload);
  }

  /**
   * 3. Live Token Tracking Hydration by trackingId (Screen P3)
   */
  trackToken(trackingId: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/track/${trackingId}`);
  }

  /**
   * 4. Pre-Session Token Cancellation & Refund Marker (Screen P3)
   */
  cancelToken(tokenId: string, payload: CancelTokenPayload = {}): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.baseUrl}/${tokenId}/cancel`, payload);
  }

  /**
   * 5. Session Active Tokens List (Screen D2 Doctor / Screen R3 Receptionist)
   */
  getSessionTokens(sessionId: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/session/${sessionId}`);
  }

  /**
   * 6. Authenticated Patient's Upcoming & Past Bookings
   */
  getMyBookings(): Observable<ApiResponse<PatientBookingsResponse>> {
    return this.http.get<ApiResponse<PatientBookingsResponse>>(`${this.baseUrl}/my`);
  }

  callQueueToken(sessionId: string, tokenNumber: number): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`/api/queue/${sessionId}/call`, { tokenNumber });
  }

  startQueueCheckup(sessionId: string, tokenNumber: number): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`/api/queue/${sessionId}/start`, { tokenNumber });
  }

  completeQueueCheckup(sessionId: string, tokenNumber: number): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`/api/queue/${sessionId}/complete`, { tokenNumber });
  }

  holdQueueToken(sessionId: string, tokenNumber: number): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`/api/queue/${sessionId}/hold`, { tokenNumber });
  }
}
