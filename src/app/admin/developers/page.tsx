import { redirect } from 'next/navigation';

export default function AdminDevelopersRedirectPage() {
  redirect('/admin/projects?tab=developers');
}
