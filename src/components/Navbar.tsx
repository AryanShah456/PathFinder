'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { GraduationCap, LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getInitial } from '@/lib/format';
import type { Profile } from '@/types/database';

interface NavbarProps {
  profile: Profile;
}

const STUDENT_LINKS = [
  { href: '/student', label: 'Browse' },
  { href: '/student/applications', label: 'My Applications' },
  { href: '/student/messages', label: 'Messages' },
  { href: '/student/profile', label: 'Profile' },
];

const PARENT_LINKS = [
  { href: '/parent', label: 'Dashboard' },
  { href: '/parent/post', label: 'List Opportunity' },
  { href: '/parent/applicants', label: 'Applicants' },
  { href: '/parent/messages', label: 'Messages' },
  { href: '/parent/profile', label: 'Profile' },
];

export function Navbar({ profile }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const links = profile.role === 'student' ? STUDENT_LINKS : PARENT_LINKS;
  const homeHref = profile.role === 'student' ? '/student' : '/parent';

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-brand-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
        <Link href={homeHref} className="flex items-center gap-2.5 text-lg font-bold text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-accent text-gray-950">
            <GraduationCap className="h-5 w-5" />
          </span>
          <span>PathFinder</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((link) => {
            const isActive =
              link.href === homeHref
                ? pathname === homeHref
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium transition-colors ${
                  isActive ? 'text-brand-accent' : 'text-gray-400 hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2.5 sm:flex">
            <span className="text-sm text-gray-200">{profile.name}</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-accent text-xs font-bold text-gray-950">
              {getInitial(profile.name)}
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-medium text-red-400 transition-colors hover:bg-red-500 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <div className="flex items-center gap-4 overflow-x-auto border-t border-white/5 px-4 py-2 md:hidden">
        {links.map((link) => {
          const isActive =
            link.href === homeHref
              ? pathname === homeHref
              : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`whitespace-nowrap text-xs font-medium ${
                isActive ? 'text-brand-accent' : 'text-gray-400'
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
