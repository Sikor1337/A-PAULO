/** Static sample data for the UI mock-up. Nothing here is fetched from the API. */

export type MockStatus = 'OBECNY' | 'DPS/ZOL' | 'BYŁY' | 'ZMARŁY';

export interface MockGroup {
  id: number;
  name: string;
  color: string;
  leader: string;
  beneficiaries: number;
}

export interface MockBeneficiary {
  id: number;
  name: string;
  address: string;
  phone: string;
  groupId: number;
  status: MockStatus;
  bo: boolean;
  volunteer: string | null;
  lastMeeting: string;
  info: string;
}

export interface MockCandidate {
  id: number;
  name: string;
  email: string;
  submitted: string;
  stage: 'NEW' | 'ONBOARDING' | 'ACCEPTED' | 'REJECTED';
  meetings: number;
}

export interface MockEvent {
  day: number; // day of the displayed grid (0 = first cell)
  title: string;
  tone: 'indigo' | 'amber' | 'emerald';
}

export const mockGroups: MockGroup[] = [
  { id: 1, name: 'Grupa Śródmieście', color: '#6366f1', leader: 'Anna Kowalska', beneficiaries: 14 },
  { id: 2, name: 'Grupa Praga', color: '#10b981', leader: 'Piotr Nowak', beneficiaries: 11 },
  { id: 3, name: 'Grupa Wola', color: '#f59e0b', leader: 'Maria Zielińska', beneficiaries: 9 },
  { id: 4, name: 'Grupa Mokotów', color: '#ec4899', leader: 'Tomasz Wiśniewski', beneficiaries: 12 },
];

export const mockBeneficiaries: MockBeneficiary[] = [
  { id: 101, name: 'Helena Bielska', address: 'ul. Wilcza 12/4', phone: '22 555 01 01', groupId: 1, status: 'OBECNY', bo: true, volunteer: 'Anna Kowalska', lastMeeting: '24 lis 2026', info: 'Potrzebuje pomocy z zakupami we wtorki. Lubi rozmowy o ogrodnictwie.' },
  { id: 102, name: 'Józef Czarnecki', address: 'ul. Targowa 45/9', phone: '22 555 01 02', groupId: 2, status: 'OBECNY', bo: true, volunteer: 'Piotr Nowak', lastMeeting: '27 lis 2026', info: 'Po operacji biodra — wizyty co tydzień, rehabilitacja w poniedziałki.' },
  { id: 103, name: 'Stanisława Dąbrowska', address: 'ul. Górczewska 8/21', phone: '22 555 01 03', groupId: 3, status: 'OBECNY', bo: false, volunteer: null, lastMeeting: '—', info: 'Nowa podopieczna — czeka na przypisanie wolontariusza.' },
  { id: 104, name: 'Zygmunt Lis', address: 'ul. Puławska 101/3', phone: '22 555 01 04', groupId: 4, status: 'OBECNY', bo: true, volunteer: 'Tomasz Wiśniewski', lastMeeting: '20 lis 2026', info: 'Wizyta księdza raz w miesiącu, ostatnia 15 listopada.' },
  { id: 105, name: 'Krystyna Maj', address: 'ul. Nowogrodzka 31/7', phone: '22 555 01 05', groupId: 1, status: 'DPS/ZOL', bo: false, volunteer: 'Ewa Jasińska', lastMeeting: '02 lis 2026', info: 'Przebywa w DPS na Bielanach — odwiedziny w soboty.' },
  { id: 106, name: 'Władysław Pawlak', address: 'ul. Ząbkowska 14/2', phone: '22 555 01 06', groupId: 2, status: 'OBECNY', bo: true, volunteer: 'Marek Szymański', lastMeeting: '25 lis 2026', info: 'Prosi o pomoc w opłacaniu rachunków.' },
  { id: 107, name: 'Irena Kowal', address: 'ul. Okopowa 58/12', phone: '22 555 01 07', groupId: 3, status: 'BYŁY', bo: false, volunteer: null, lastMeeting: '11 sie 2026', info: 'Przeprowadziła się do rodziny poza Warszawę.' },
  { id: 108, name: 'Edward Sikora', address: 'ul. Różana 6/1', phone: '22 555 01 08', groupId: 4, status: 'OBECNY', bo: true, volunteer: 'Joanna Lewandowska', lastMeeting: '28 lis 2026', info: 'Lubi szachy — wolontariusz przynosi planszę.' },
];

export const mockCandidates: MockCandidate[] = [
  { id: 1, name: 'Karolina Michalska', email: 'k.michalska@example.com', submitted: '28 lis', stage: 'NEW', meetings: 0 },
  { id: 2, name: 'Bartosz Król', email: 'bartosz.krol@example.com', submitted: '26 lis', stage: 'NEW', meetings: 0 },
  { id: 3, name: 'Aleksandra Wójcik', email: 'ola.wojcik@example.com', submitted: '12 lis', stage: 'ONBOARDING', meetings: 3 },
  { id: 4, name: 'Michał Adamski', email: 'm.adamski@example.com', submitted: '09 lis', stage: 'ONBOARDING', meetings: 2 },
  { id: 5, name: 'Natalia Pawłowska', email: 'natalia.p@example.com', submitted: '02 lis', stage: 'ONBOARDING', meetings: 1 },
  { id: 6, name: 'Rafał Sobczak', email: 'rafal.s@example.com', submitted: '18 paź', stage: 'ACCEPTED', meetings: 4 },
  { id: 7, name: 'Dominika Frąckowiak', email: 'd.frackowiak@example.com', submitted: '10 paź', stage: 'REJECTED', meetings: 1 },
];

/** Grid starts on Monday 30 Nov 2026 (5 weeks → 31 Dec + early Jan). */
export const mockCalendarStart = new Date(2026, 10, 30);

export const mockEvents: MockEvent[] = [
  { day: 2, title: 'Spotkanie wdrożeniowe #4', tone: 'amber' },
  { day: 5, title: 'Msza za podopiecznych', tone: 'indigo' },
  { day: 6, title: 'Mikołajki w Pradze', tone: 'emerald' },
  { day: 10, title: 'Zebranie przewodników', tone: 'indigo' },
  { day: 15, title: 'Zbiórka darów', tone: 'emerald' },
  { day: 17, title: 'Karty BO — termin', tone: 'amber' },
  { day: 23, title: 'Wigilia Parafialna', tone: 'emerald' },
  { day: 24, title: 'Dzień wolny', tone: 'indigo' },
];

export const mockAttention = [
  { id: 'rec', tone: 'indigo', title: '2 nowe zgłoszenia kandydatów czekają na decyzję', hint: 'Najstarsze: 5 dni', to: 'recruitment', cta: 'Przejrzyj' },
  { id: 'vol', tone: 'amber', title: '1 podopieczna bez przypisanego wolontariusza', hint: 'Stanisława Dąbrowska · Grupa Wola', to: 'beneficiaries', cta: 'Przypisz' },
  { id: 'bo', tone: 'rose', title: '45 kart BO za listopad nie zostało jeszcze dodanych', hint: 'Termin: 17 grudnia', to: 'bo', cta: 'Zobacz braki' },
  { id: 'task', tone: 'amber', title: '2 zadania z terminem w tym tygodniu', hint: 'Dział „Transport”, dział „Zbiórki”', to: 'tasks', cta: 'Otwórz zadania' },
] as const;

export const mockTasks = [
  { id: 1, title: 'Zamówić paczki na Mikołajki', due: 'pt, 4 gru', done: false },
  { id: 2, title: 'Potwierdzić transport dla grupy Praga', due: 'czw, 3 gru', done: false },
  { id: 3, title: 'Uzupełnić listę wolontariuszy na Wigilię', due: 'pn, 14 gru', done: true },
];
