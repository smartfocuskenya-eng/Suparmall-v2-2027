import type { Metadata } from 'next';
import { RegisterPage } from '@/components/pages/auth-pages';

export const metadata: Metadata = { title: 'Create account' };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <RegisterPage next={next} />;
}
