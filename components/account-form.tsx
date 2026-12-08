"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LockKeyhole, UserRound, Mail, Loader2, CheckCircle2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useLoginMutation, useRegisterMutation } from "@/store/auth";
import { loginSchema, registerSchema } from "@/store/validations/auth";
import { ApiError } from "@/store";
import { getSignInDestination } from "@/lib/auth-navigation";

export function AccountForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const registering = mode === "register";

  const loginMutation = useLoginMutation();
  const registerMutation = useRegisterMutation();

  const [message, setMessage] = useState<{ text: string; type: "error" | "success" } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const isPending = loginMutation.isPending || registerMutation.isPending;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setFieldErrors({});

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    if (registering) {
      const name = String(form.get("name") ?? "").trim();
      const confirmPassword = String(form.get("confirmPassword") ?? "");

      const result = registerSchema.safeParse({ name, email, password, confirmPassword });
      if (!result.success) {
        const errors: Record<string, string> = {};
        for (const issue of result.error.issues) {
          const field = issue.path[0];
          if (field) errors[String(field)] = issue.message;
        }
        setFieldErrors(errors);
        return;
      }

      try {
        await registerMutation.mutateAsync({ name, email, password });
        setMessage({
          text: "Account registered successfully! Redirecting to sign in...",
          type: "success",
        });
        setTimeout(() => {
          router.push("/login");
        }, 1500);
      } catch (err) {
        const errorMsg =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to create account. Please check your connection and try again.";
        setMessage({ text: errorMsg, type: "error" });
      }
    } else {
      const result = loginSchema.safeParse({ email, password });
      if (!result.success) {
        const errors: Record<string, string> = {};
        for (const issue of result.error.issues) {
          const field = issue.path[0];
          if (field) errors[String(field)] = issue.message;
        }
        setFieldErrors(errors);
        return;
      }

      try {
        await loginMutation.mutateAsync({ email, password });
        const destination = getSignInDestination(window.location.search);
        setMessage({
          text: "Signed in successfully! Redirecting...",
          type: "success",
        });
        router.replace(destination);
      } catch (err) {
        const errorMsg =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Failed to sign in. Please verify your credentials.";
        setMessage({ text: errorMsg, type: "error" });
      }
    }
  }

  return (
    <div className="border border-line bg-white p-6 md:p-8">
      <p className="mb-6 text-sm text-ink/60">
        {registering ? "Create an account for a quicker shop." : "Sign in to your account."}
      </p>
      <p className="mb-6 border-l-2 border-forest/40 bg-recess px-4 py-3 text-sm leading-6 text-ink/75">
        Local demo only. Use sample details; passwords are never sent to a server or saved.
      </p>

      <form onSubmit={onSubmit} className="grid gap-5" noValidate>
        {registering ? (
          <Field
            label="Name"
            name="name"
            type="text"
            autoComplete="name"
            error={fieldErrors.name}
            disabled={isPending}
            required
          />
        ) : null}

        <Field
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          error={fieldErrors.email}
          disabled={isPending}
          required
        />

        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete={registering ? "new-password" : "current-password"}
          minLength={8}
          error={fieldErrors.password}
          disabled={isPending}
          required
        />

        {registering ? (
          <Field
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            error={fieldErrors.confirmPassword}
            disabled={isPending}
            required
          />
        ) : null}

        <button
          type="submit"
          className="btn mt-2 w-full flex items-center justify-center gap-2"
          disabled={isPending}
        >
          {isPending ? (
            <>
              <Loader2 className="animate-spin" size={18} />
              <span>{registering ? "Creating account..." : "Signing in..."}</span>
            </>
          ) : (
            <span>{registering ? "Create account" : "Login"}</span>
          )}
        </button>
      </form>

      {message ? (
        <div
          role="status"
          className={`mt-4 p-3 text-sm flex items-start gap-2.5 rounded-sm ${
            message.type === "success"
              ? "bg-forest/10 text-forest border border-forest/20"
              : "bg-ember/10 text-ember border border-ember/20"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
          ) : null}
          <span>{message.text}</span>
        </div>
      ) : null}

      <p className="mt-6 border-t border-line pt-5 text-sm text-ink/65">
        {registering ? "Already have an account? " : "New to the shop? "}
        <Link className="link text-ink" href={registering ? "/login" : "/register"}>
          {registering ? "Login" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}

function Field({
  label,
  name,
  type,
  autoComplete,
  minLength,
  required,
  error,
  disabled,
}: {
  label: string;
  name: string;
  type: string;
  autoComplete: string;
  minLength?: number;
  required?: boolean;
  error?: string;
  disabled?: boolean;
}) {
  const Icon = name.toLowerCase().includes("password")
    ? LockKeyhole
    : name.toLowerCase().includes("email")
      ? Mail
      : UserRound;

  return (
    <div className="block text-sm">
      <label htmlFor={`account-${name}`} className="block font-medium text-ink">
        {label}
      </label>
      <div className="relative mt-2 block">
        <Icon
          size={17}
          strokeWidth={1.7}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-forest/70"
          aria-hidden="true"
        />
        <input
          id={`account-${name}`}
          name={name}
          type={type}
          autoComplete={autoComplete}
          minLength={minLength}
          required={required}
          disabled={disabled}
          className={`input input-with-icon w-full ${
            error ? "border-ember focus:ring-ember" : ""
          } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
        />
      </div>
      {error ? (
        <p className="mt-1.5 text-xs text-ember font-medium" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
