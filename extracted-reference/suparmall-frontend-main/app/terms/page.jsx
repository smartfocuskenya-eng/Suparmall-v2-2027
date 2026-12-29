import LegalDoc from '@/components/LegalDoc';
import { LEGAL } from '@/lib/legal';

export const metadata = { title: 'Terms of Service' };

export default function TermsPage() {
  return <LegalDoc doc={LEGAL.terms} other={{ href: '/privacy', label: 'Privacy Policy' }} />;
}
