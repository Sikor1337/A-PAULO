import { useState } from 'react';
import type { FormEvent } from 'react';
import Modal from '@/components/ui/Modal';
import { TextInput } from '@/components/ui/form';
import { useOwnVolunteerProfile } from '@/hooks/useVolunteers';
import { parseApiError } from '@/lib/errors';
import { useAuthStore } from '@/stores/authStore';

/** Accounts that skip recruitment (staff/admin) can get a volunteer profile; candidates get theirs on acceptance. */
const ELIGIBLE_STATUSES = ['regular', 'admin'];

const VolunteerProfileForm = ({ onDismiss }: { onDismiss: () => void }) => {
  const user = useAuthStore((state) => state.user);
  const { create } = useOwnVolunteerProfile(false);
  const [fullName, setFullName] = useState(`${user?.first_name ?? ''} ${user?.last_name ?? ''}`.trim());
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!fullName.trim()) {
      setError('Podaj imię i nazwisko');
      return;
    }
    setError('');
    create.mutate(
      { full_name: fullName.trim(), phone: phone.trim() || undefined },
      { onError: (err) => setError(parseApiError(err, 'Nie udało się utworzyć profilu.')) },
    );
  };

  return (
    <Modal onClose={onDismiss} closeOnBackdrop={false}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-gray-950">Uzupełnij profil wolontariusza</h2>
          <p className="mt-2 text-sm text-gray-600">
            Twoje konto nie ma jeszcze profilu wolontariusza, a jest potrzebny m.in. do dołączania do
            działów. Wypełnij podstawowe dane — nie wymaga to ankiety rekrutacyjnej.
          </p>
        </div>
        <TextInput label="Imię i nazwisko" name="full_name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <TextInput label="E-mail" name="email" value={user?.email ?? ''} readOnly disabled hint="Adres z Twojego konta." />
        <TextInput label="Telefon (opcjonalnie)" name="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        {error && (
          <p role="alert" className="text-sm font-semibold text-red-600">
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onDismiss} className="min-h-11 rounded-lg px-4 py-2 font-semibold text-gray-700 hover:bg-gray-100">
            Później
          </button>
          <button
            type="submit"
            disabled={create.isPending}
            className="min-h-11 rounded-lg bg-indigo-600 px-5 py-2 font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {create.isPending ? 'Zapisywanie…' : 'Utwórz profil'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

/** Asks accounts without a volunteer profile to create one (first-run onboarding). */
const VolunteerProfilePrompt = () => {
  const { isAuthenticated, user } = useAuthStore();
  const [dismissed, setDismissed] = useState(false);
  const eligible = isAuthenticated && !!user && ELIGIBLE_STATUSES.includes(user.status);
  const { profile } = useOwnVolunteerProfile(eligible);

  if (!eligible || dismissed || profile.isLoading || profile.isError || profile.data !== null) return null;
  return <VolunteerProfileForm onDismiss={() => setDismissed(true)} />;
};

export default VolunteerProfilePrompt;
