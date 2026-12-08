import type { FormEventHandler } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import type { AccountMessage } from "./types";

export function SecurityTab({
  passwordMessage,
  passwordErrors,
  isSaving,
  onSubmit,
}: {
  passwordMessage: AccountMessage | null;
  passwordErrors: Record<string, string>;
  isSaving: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
}) {
  return (
    <div className="border border-line bg-white p-6 md:p-8">
      <div className="pb-5 border-b border-line">
        <h2 className="font-serif text-2xl tracking-tight">Security & Credentials</h2>
        <p className="text-sm text-ink/60 mt-0.5">Update your password to keep your account safe. Passwords must be at least 12 characters.</p>
      </div>

      {passwordMessage && (
        <div className={`mt-6 flex items-center gap-3 p-4 text-sm ${passwordMessage.type === "success"
          ? "bg-forest/10 border border-forest/30 text-forest"
          : "bg-ember/10 border border-ember/30 text-ember"
          }`}>
          {passwordMessage.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{passwordMessage.text}</span>
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-6 grid gap-5 max-w-md">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-ink/75 mb-1.5">Current Password *</label>
          <input type="password" name="currentPassword" required className="w-full border border-line bg-paper px-3.5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-forest" />
          {passwordErrors.currentPassword && <p className="mt-1 text-xs text-ember">{passwordErrors.currentPassword}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-ink/75 mb-1.5">New Password * (min. 12 characters)</label>
          <input type="password" name="newPassword" minLength={12} maxLength={128} required className="w-full border border-line bg-paper px-3.5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-forest" />
          {passwordErrors.newPassword && <p className="mt-1 text-xs text-ember">{passwordErrors.newPassword}</p>}
        </div>

        <div className="pt-2">
          <button type="submit" disabled={isSaving} className="btn inline-flex items-center gap-2">
            {isSaving && <Loader2 className="animate-spin" size={16} />}
            <span>Update Password</span>
          </button>
        </div>
      </form>
    </div>
  );
}
