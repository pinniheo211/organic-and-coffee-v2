import Link from "next/link";
import { UserRound } from "lucide-react";
import { PageHero } from "@/components/page-hero";

export function AccountSignedOut() {
  return (
    <article>
      <PageHero title="My Account" eyebrow="The Organic Market">
        Sign in to access your orders, profile, and delivery addresses.
      </PageHero>
      <div className="mx-auto max-w-[38rem] px-5 py-20 text-center">
        <div className="mx-auto mb-6 grid size-16 place-items-center rounded-full bg-recess text-ink/70">
          <UserRound size={32} />
        </div>
        <h2 className="font-serif text-2xl tracking-tight mb-3">You are not signed in</h2>
        <p className="text-ink/65 mb-8 text-sm md:text-base">
          Please log in with your email and password to view your account dashboard.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link href="/login" className="btn min-w-32">Sign In</Link>
          <Link href="/register" className="btn-line min-w-32">Create Account</Link>
        </div>
      </div>
    </article>
  );
}
