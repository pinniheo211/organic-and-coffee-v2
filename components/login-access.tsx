"use client";

import { getSignInDestination } from "@/lib/auth-navigation";
import { useProfileQuery } from "@/store/auth";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

export function LoginAccess({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: profile, isPending, isSuccess } = useProfileQuery();
  const authenticated = isSuccess && Boolean(profile?.data?.id);

  useEffect(() => {
    if (authenticated) {
      router.replace(getSignInDestination(window.location.search));
    }
  }, [authenticated, router]);

  if (isPending || authenticated) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-3 px-5 py-16 text-ink/60" role="status">
        <Loader2 size={20} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
        {authenticated ? "Redirecting…" : "Checking your sign-in status…"}
      </div>
    );
  }

  return children;
}
