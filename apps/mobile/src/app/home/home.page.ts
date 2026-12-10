import { Component, signal } from '@angular/core';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  IonButton,
  IonBadge,
  IonList,
  IonItem,
  IonLabel,
} from '@ionic/angular';
import { AppointmentDto } from '@medical-proj/shared-models';

@Component({
  selector: 'app-home',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonButton,
    IonBadge,
    IonList,
    IonItem,
    IonLabel,
  ],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
})
export class HomePage {
  protected nextAppointment = signal<AppointmentDto>({
    id: 'appt_101',
    patientId: 'pat_01',
    doctorId: 'doc_sarah',
    scheduledAt: 'Tomorrow, 10:30 AM',
    status: 'SCHEDULED',
    notes: 'Routine blood pressure and health checkup',
  });
}
