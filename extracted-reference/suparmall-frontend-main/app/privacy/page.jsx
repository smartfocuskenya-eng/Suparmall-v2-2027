import LegalDoc from '@/components/LegalDoc';
import { LEGAL } from '@/lib/legal';

export const metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return <LegalDoc doc={LEGAL.privacy} other={{ href: '/terms', label: 'Terms of Service' }} />;
}
