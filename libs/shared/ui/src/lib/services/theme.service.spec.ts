import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  let service: ThemeService;

  beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation(query => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    TestBed.configureTestingModule({
      providers: [ThemeService],
    });
    service = TestBed.inject(ThemeService);
  });

  it('should initialize with default system theme', () => {
    expect(service.theme()).toBe('system');
  });

  it('should set explicit light theme and update document attribute', () => {
    service.setTheme('light');
    expect(service.theme()).toBe('light');
    expect(service.activeMode()).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('med_theme')).toBe('light');
  });

  it('should set explicit dark theme and update document attribute', () => {
    service.setTheme('dark');
    expect(service.theme()).toBe('dark');
    expect(service.activeMode()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('med_theme')).toBe('dark');
  });

  it('should toggle theme from light to dark and vice versa', () => {
    service.setTheme('light');
    expect(service.activeMode()).toBe('light');

    service.toggleTheme();
    expect(service.activeMode()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    service.toggleTheme();
    expect(service.activeMode()).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });
});
