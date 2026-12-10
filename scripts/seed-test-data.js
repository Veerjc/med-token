const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  const filePath = path.resolve(__dirname, '..', 'test-data.json');
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const defaultHash = await bcrypt.hash('Test@1234', 10);

  // 1. Onboarding Agents
  for (const agent of raw.onboardingAgents || []) {
    const user = await prisma.user.upsert({
      where: { phone: agent.phone },
      update: { name: agent.name, email: agent.email, role: 'ONBOARDING_PARTNER', isActive: true },
      create: {
        name: agent.name,
        phone: agent.phone,
        email: agent.email,
        passwordHash: defaultHash,
        mustChangePassword: true,
        role: 'ONBOARDING_PARTNER',
        isActive: true,
      },
    });

    await prisma.onboardingPartner.upsert({
      where: { referralCode: agent.referralCode },
      update: { name: agent.name, phone: agent.phone, email: agent.email, userId: user.id },
      create: {
        userId: user.id,
        name: agent.name,
        phone: agent.phone,
        email: agent.email,
        referralCode: agent.referralCode,
        commissionPercentage: agent.commissionPercentage ?? 10.0,
        overrideCommissionPercentage: agent.overrideCommissionPercentage ?? 2.0,
        isActive: true,
      },
    });
  }

  // 2. Organizations -> ClinicAdmin -> Clinics -> Doctors & Receptionists
  for (const org of raw.organizations || []) {
    const savedOrg = await prisma.organization.upsert({
      where: { slug: org.slug },
      update: { name: org.name, displayType: org.displayType, isActive: true },
      create: {
        name: org.name,
        slug: org.slug,
        displayType: org.displayType,
        contactPhone: org.contactPhone,
        contactEmail: org.contactEmail,
        platformFeePercent: org.platformFeePercent ?? 3.0,
        referralCode: org.referralCode || null,
        isActive: true,
      },
    });

    if (org.clinicAdmin) {
      await prisma.user.upsert({
        where: { phone: org.clinicAdmin.phone },
        update: {
          name: org.clinicAdmin.name,
          email: org.clinicAdmin.email,
          role: 'CLINIC_ADMIN',
          organizationId: savedOrg.id,
          isActive: true,
        },
        create: {
          name: org.clinicAdmin.name,
          phone: org.clinicAdmin.phone,
          email: org.clinicAdmin.email,
          passwordHash: defaultHash,
          mustChangePassword: true,
          role: 'CLINIC_ADMIN',
          organizationId: savedOrg.id,
          isActive: true,
        },
      });
    }

    for (const clinic of org.clinics || []) {
      const savedClinic = await prisma.clinic.upsert({
        where: { clinicQrSlug: clinic.clinicQrSlug },
        update: { name: clinic.name, city: clinic.city, address: clinic.address, isActive: true },
        create: {
          organizationId: savedOrg.id,
          name: clinic.name,
          clinicQrSlug: clinic.clinicQrSlug,
          city: clinic.city,
          address: clinic.address,
          contactPhone: clinic.contactPhone || null,
          isActive: true,
        },
      });

      for (const doc of clinic.doctors || []) {
        const docUser = await prisma.user.upsert({
          where: { phone: doc.phone },
          update: {
            name: doc.name,
            email: doc.email,
            role: 'DOCTOR',
            organizationId: savedOrg.id,
            clinicId: savedClinic.id,
            isActive: true,
          },
          create: {
            name: doc.name,
            phone: doc.phone,
            email: doc.email,
            passwordHash: defaultHash,
            mustChangePassword: true,
            role: 'DOCTOR',
            organizationId: savedOrg.id,
            clinicId: savedClinic.id,
            isActive: true,
          },
        });

        await prisma.doctor.upsert({
          where: { doctorQrSlug: doc.doctorQrSlug },
          update: {
            specialization: doc.specialization,
            consultationFee: doc.consultationFee,
            isActive: true,
          },
          create: {
            userId: docUser.id,
            organizationId: savedOrg.id,
            clinicId: savedClinic.id,
            specialization: doc.specialization,
            qualifications: doc.qualifications || null,
            registrationNumber: doc.registrationNumber || null,
            experienceYears: doc.experienceYears ?? null,
            consultationFee: doc.consultationFee ?? 0,
            defaultSlotDurationMins: doc.defaultSlotDurationMins ?? 10,
            defaultTokenCapacity: doc.defaultTokenCapacity ?? 30,
            doctorQrSlug: doc.doctorQrSlug,
            isActive: true,
          },
        });
      }

      for (const rec of clinic.receptionists || []) {
        await prisma.user.upsert({
          where: { phone: rec.phone },
          update: {
            name: rec.name,
            email: rec.email,
            role: 'RECEPTIONIST',
            organizationId: savedOrg.id,
            clinicId: savedClinic.id,
            isActive: true,
          },
          create: {
            name: rec.name,
            phone: rec.phone,
            email: rec.email,
            passwordHash: defaultHash,
            mustChangePassword: true,
            role: 'RECEPTIONIST',
            organizationId: savedOrg.id,
            clinicId: savedClinic.id,
            isActive: true,
          },
        });
      }
    }
  }

  // 3. Patients
  for (const pat of raw.patients || []) {
    await prisma.user.upsert({
      where: { phone: pat.phone },
      update: { name: pat.name, email: pat.email, role: 'PATIENT', isActive: true },
      create: {
        name: pat.name,
        phone: pat.phone,
        email: pat.email,
        passwordHash: defaultHash,
        mustChangePassword: true,
        role: 'PATIENT',
        gender: pat.gender || null,
        dateOfBirth: pat.dateOfBirth ? new Date(pat.dateOfBirth) : null,
        isActive: true,
      },
    });
  }

  console.log('Seeded test-data.json successfully.');
}

main()
  .catch(err => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
