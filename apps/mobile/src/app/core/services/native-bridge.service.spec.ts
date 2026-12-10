import { TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';
import { signal } from '@angular/core';
import { AuthService } from '@medical-proj/shared-data-access';
import { NativeBridgeService } from './native-bridge.service';

describe('NativeBridgeService', () => {
  let service: NativeBridgeService;
  let mockAuth: {
    accessToken: ReturnType<typeof signal<string | null>>;
    isTokenExpired: jest.Mock;
    handleSessionExpired: jest.Mock;
  };

  beforeEach(() => {
    mockAuth = {
      accessToken: signal<string | null>('expired-jwt'),
      isTokenExpired: jest.fn().mockReturnValue(true),
      handleSessionExpired: jest.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        NativeBridgeService,
        { provide: AuthService, useValue: mockAuth },
        { provide: Location, useValue: { back: jest.fn() } },
      ],
    });
    service = TestBed.inject(NativeBridgeService);
  });

  it('should call handleSessionExpired when token is expired on resume check', () => {
    service.checkSessionValidity();
    expect(mockAuth.handleSessionExpired).toHaveBeenCalledTimes(1);
  });
});
