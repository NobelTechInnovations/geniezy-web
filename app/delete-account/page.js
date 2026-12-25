import DeleteAccount from './DeleteAccount';

export const metadata = {
  title: 'Delete your account',
  description: 'How to delete your Oykloom account, what is erased, and what we keep because tax law asks us to.',
};

/** Open to everyone: the app stores link here. Signed-in buyers delete their account on it. */
export default function DeleteAccountPage() {
  return <DeleteAccount />;
}
