import { test, expect, BrowserContext } from '@playwright/test';

async function seedRoleSession(
  context: BrowserContext,
  baseURL: string,
  user: {
    id: string;
    name: string;
    phone: string;
    email: string;
    role: 'PATIENT' | 'DOCTOR' | 'CLINIC_ADMIN' | 'SUPER_ADMIN';
    clinicId?: string;
  },
) {
  const page = await context.newPage();
  await page.goto(`${baseURL}/login`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(u => {
    localStorage.setItem('med_access_token', `e2e-token-${u.id}`);
    localStorage.setItem('med_user', JSON.stringify(u));
  }, user);
  return page;
}

test.describe('Multi-Role Isolated Browser Sessions (4 Patients + Doctor + Clinic Admin + Super Admin)', () => {
  test('opens all 7 roles simultaneously with isolated sessions and enforces role routing', async ({
    browser,
    baseURL,
  }) => {
    const url = baseURL || 'http://localhost:4200';

    const contexts = await Promise.all(Array.from({ length: 7 }, () => browser.newContext()));

    try {
      const [p1Ctx, p2Ctx, p3Ctx, p4Ctx, docCtx, clinicAdminCtx, superAdminCtx] = contexts;

      const [p1, p2, p3, p4, doctor, clinicAdmin, superAdmin] = await Promise.all([
        seedRoleSession(p1Ctx, url, {
          id: 'pat-1',
          name: 'Patient One',
          phone: '+919000000001',
          email: 'p1@test.com',
          role: 'PATIENT',
        }),
        seedRoleSession(p2Ctx, url, {
          id: 'pat-2',
          name: 'Patient Two',
          phone: '+919000000002',
          email: 'p2@test.com',
          role: 'PATIENT',
        }),
        seedRoleSession(p3Ctx, url, {
          id: 'pat-3',
          name: 'Patient Three',
          phone: '+919000000003',
          email: 'p3@test.com',
          role: 'PATIENT',
        }),
        seedRoleSession(p4Ctx, url, {
          id: 'pat-4',
          name: 'Patient Four',
          phone: '+919000000004',
          email: 'p4@test.com',
          role: 'PATIENT',
        }),
        seedRoleSession(docCtx, url, {
          id: 'doc-1',
          name: 'Dr. Test',
          phone: '+919000000010',
          email: 'doc@test.com',
          role: 'DOCTOR',
          clinicId: 'clinic-1',
        }),
        seedRoleSession(clinicAdminCtx, url, {
          id: 'ca-1',
          name: 'Clinic Admin',
          phone: '+919000000020',
          email: 'ca@test.com',
          role: 'CLINIC_ADMIN',
          clinicId: 'clinic-1',
        }),
        seedRoleSession(superAdminCtx, url, {
          id: 'sa-1',
          name: 'Super Admin',
          phone: '+919000000030',
          email: 'sa@test.com',
          role: 'SUPER_ADMIN',
        }),
      ]);

      await Promise.all([
        p1.goto(`${url}/search`),
        p2.goto(`${url}/search`),
        p3.goto(`${url}/search`),
        p4.goto(`${url}/search`),
        doctor.goto(`${url}/doctor/dashboard`),
        clinicAdmin.goto(`${url}/clinic-admin/dashboard`),
        superAdmin.goto(`${url}/admin/directory`),
      ]);

      await expect(p1).toHaveURL(/\/search/);
      await expect(p2).toHaveURL(/\/search/);
      await expect(p3).toHaveURL(/\/search/);
      await expect(p4).toHaveURL(/\/search/);
      await expect(doctor).toHaveURL(/\/doctor\/dashboard/);
      await expect(clinicAdmin).toHaveURL(/\/clinic-admin\/dashboard/);
      await expect(superAdmin).toHaveURL(/\/admin\/directory/);

      // Verify Doctor, Clinic Admin, and Super Admin can all access /sessions/new
      await Promise.all([
        doctor.goto(`${url}/sessions/new`),
        clinicAdmin.goto(`${url}/sessions/new`),
        superAdmin.goto(`${url}/sessions/new`),
      ]);
      await expect(doctor).toHaveURL(/\/sessions\/new/);
      await expect(clinicAdmin).toHaveURL(/\/sessions\/new/);
      await expect(superAdmin).toHaveURL(/\/sessions\/new/);
    } finally {
      await Promise.all(contexts.map(c => c.close()));
    }
  });
});
