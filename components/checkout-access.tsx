"use client";

import { CheckoutForm } from "@/components/checkout-form";
import { useProfileQuery } from "@/store/auth";
import { ApiError } from "@/store";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

const checkoutPath = "/shop/checkout";

export function CheckoutAccess() {
  const router = useRouter();
  const { data: profile, isPending, isFetching, isSuccess, error, refetch } = useProfileQuery();
  // /me verifies the current credentials and uses the same response as the account page.
  const authenticated = isSuccess && Boolean(profile?.data?.id);
  const signInRequired = error instanceof ApiError && error.status === 401;

  useEffect(() => {
    if (signInRequired) {
      router.replace(`/login?next=${encodeURIComponent(checkoutPath)}`);
    }
  }, [signInRequired, router]);

  if (isPending || (!authenticated && isFetching)) {
    return (
      <p className="flex min-h-48 items-center justify-center gap-3 text-ink/60" role="status" aria-live="polite">
        <span className="size-5 animate-spin rounded-full border-2 border-ink/20 border-t-ember" aria-hidden="true" />
        Checking your sign-in status…
      </p>
    );
  }

  if (signInRequired) {
    return (
      <section className="grid min-h-48 content-center justify-items-start gap-4" aria-labelledby="checkout-login-title">
        <h2 id="checkout-login-title" className="font-serif text-2xl">Sign in required</h2>
        <p className="text-ink/65">Please sign in to continue to checkout.</p>
        <Link className="btn" href={`/login?next=${encodeURIComponent(checkoutPath)}`}>
          Sign in to continue
        </Link>
      </section>
    );
  }

  if (!authenticated) {
    return (
      <div className="grid min-h-48 content-center justify-items-start gap-4">
        <p className="text-ink/65" role="alert">We couldn’t verify your account. Please try again.</p>
        <button type="button" className="btn" onClick={() => void refetch()}>
          Try again
        </button>
      </div>
    );
  }

  return <CheckoutForm profile={profile?.data} />;
}
