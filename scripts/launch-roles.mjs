import { chromium } from '@playwright/test';

const BASE_URL = process.env['PLAYWRIGHT_BASE_URL'] || 'http://localhost:4200';
const API_URL = process.env['PLAYWRIGHT_API_URL'] || 'http://localhost:3000/api';

const ROLE_WINDOWS = [
  {
    label: 'Patient 1',
    route: '/search',
    x: 0,
    y: 0,
    width: 460,
    height: 460,
  },
  {
    label: 'Patient 2',
    route: '/search',
    x: 470,
    y: 0,
    width: 460,
    height: 460,
  },
  {
    label: 'Patient 3',
    route: '/search',
    x: 940,
    y: 0,
    width: 460,
    height: 460,
  },
  {
    label: 'Patient 4',
    route: '/search',
    x: 0,
    y: 480,
    width: 460,
    height: 460,
  },
  {
    label: 'Patient 5',
    route: '/search',
    x: 0,
    y: 480,
    width: 460,
    height: 460,
  },
  {
    label: 'Patient 6',
    route: '/search',
    x: 0,
    y: 480,
    width: 460,
    height: 460,
  },
  {
    label: 'Patient 7',
    route: '/search',
    x: 0,
    y: 480,
    width: 460,
    height: 460,
  },
  {
    label: 'Patient 8',
    route: '/search',
    x: 0,
    y: 480,
    width: 460,
    height: 460,
  },
  {
    label: 'Patient 9',
    route: '/search',
    x: 0,
    y: 480,
    width: 460,
    height: 460,
  },
  {
    label: 'Patient 10',
    route: '/search',
    x: 0,
    y: 480,
    width: 460,
    height: 460,
  },
  {
    label: 'Doctor',
    route: '/doctor/dashboard',
    email: process.env['DOCTOR_EMAIL'],
    password: process.env['DOCTOR_PASSWORD'],
    x: 470,
    y: 480,
    width: 520,
    height: 520,
  },
  {
    label: 'Doctor',
    route: '/doctor/dashboard',
    email: process.env['DOCTOR_EMAIL'],
    password: process.env['DOCTOR_PASSWORD'],
    x: 470,
    y: 480,
    width: 520,
    height: 520,
  },
  // ,
  // {
  //   label: 'Clinic Admin',
  //   route: '/clinic-admin/dashboard',
  //   email: process.env['CLINIC_ADMIN_EMAIL'],
  //   password: process.env['CLINIC_ADMIN_PASSWORD'],
  //   x: 1000,
  //   y: 480,
  //   width: 520,
  //   height: 520,
  // },
  {
    label: 'Super Admin',
    route: '/admin/directory',
    email: process.env['SUPER_ADMIN_EMAIL'],
    password: process.env['SUPER_ADMIN_PASSWORD'],
    x: 240,
    y: 120,
    width: 900,
    height: 680,
  },
];

async function tryApiLogin(email, password) {
  if (!email || !password) return null;
  try {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? null;
  } catch {
    return null;
  }
}

async function main() {
  console.log(`Launching 7 isolated Playwright role windows against ${BASE_URL}...`);
  const browser = await chromium.launch({ headless: false });

  for (const win of ROLE_WINDOWS) {
    const context = await browser.newContext({
      viewport: { width: win.width, height: win.height },
    });
    const page = await context.newPage();

    // Position window when supported by Chromium CDP
    try {
      const cdp = await context.newCDPSession(page);
      const { windowId } = await cdp.send('Browser.getWindowForTarget');
      await cdp.send('Browser.setWindowBounds', {
        windowId,
        bounds: { left: win.x, top: win.y, width: win.width, height: win.height },
      });
    } catch {
      // Non-fatal on headless/WM environments
    }

    const authData = await tryApiLogin(win.email, win.password);
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });

    if (authData?.accessToken && authData?.user) {
      await page.evaluate(
        ({ token, user }) => {
          localStorage.setItem('med_access_token', token);
          localStorage.setItem('med_user', JSON.stringify(user));
        },
        { token: authData.accessToken, user: authData.user },
      );
      await page.goto(`${BASE_URL}${win.route}`, { waitUntil: 'domcontentloaded' });
      console.log(`  ✔ ${win.label}: logged in & opened ${win.route}`);
    } else if (win.route === '/search') {
      await page.goto(`${BASE_URL}${win.route}`, { waitUntil: 'domcontentloaded' });
      console.log(`  ✔ ${win.label}: opened ${win.route}`);
    } else {
      console.log(`  • ${win.label}: opened /login (set env credentials for auto-login)`);
    }

    await page.evaluate(label => {
      document.title = `[${label}] ${document.title}`;
    }, win.label);
  }

  console.log('\nAll 7 isolated role windows are open. Press Ctrl+C to close.');
  await new Promise(() => undefined);
}

main().catch(err => {
  console.error('Failed to launch multi-role Playwright windows:', err);
  process.exit(1);
});
