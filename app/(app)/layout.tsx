"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

function NavItem({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const active = pathname === href;

  return (
    <Link
      href={href}
      className={`block w-full rounded-lg px-3 py-2 text-sm font-medium transition
        ${active ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}
    >
      {label}
    </Link>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* LEFT SIDEBAR */}
      <aside className="w-64 bg-white border-r flex flex-col">
        <div className="px-5 py-5 border-b">
          <div className="text-lg font-semibold">Googly Tech Staffing</div>
          <div className="text-xs text-slate-500 mt-1">Internal Portal</div>
        </div>

        <nav className="p-4 space-y-2 flex-1">
          <NavItem href="/dashboard" label="Dashboard" />
          <NavItem href="/candidates" label="Candidates" />
          <NavItem href="/clients" label="Clients" />
          <NavItem href="/submissions" label="Submissions" />
          <NavItem href="/status-history" label="Status History" />
          {/* ✅ NEW MENU ITEM */}
        </nav>

        <div className="p-4">
          <button
            onClick={handleLogout}
            className="w-full rounded-lg border px-3 py-2 text-sm font-medium hover:bg-slate-100"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* RIGHT CONTENT */}
      <main className="flex-1">
        {/* TOP BAR */}
        <div className="h-14 bg-white border-b flex items-center justify-between px-6">
          <div className="text-sm text-slate-600">
            Googly Tech Staffing • <span className="font-medium">Portal</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs text-slate-500">Admin</div>
              <div className="text-sm font-medium text-slate-700">Signed in</div>
            </div>
            <div className="h-9 w-9 rounded-full bg-slate-900 text-white flex items-center justify-center font-semibold">
              G
            </div>
          </div>
        </div>

        {/* PAGE CONTENT */}
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}