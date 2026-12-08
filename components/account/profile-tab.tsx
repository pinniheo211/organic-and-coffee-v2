import type { FormEventHandler } from "react";
import { AlertCircle, CheckCircle2, Clock, Loader2, Mail, Phone, UserRound } from "lucide-react";
import type { User } from "@/store/types/auth";
import type { AccountMessage } from "./types";

export interface ProfileTabProps {
  currentUser?: User | null;
  editingProfile: boolean;
  profileMessage: AccountMessage | null;
  profileErrors: Record<string, string>;
  isSaving: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
}

export function ProfileTab({
  currentUser,
  editingProfile,
  profileMessage,
  profileErrors,
  isSaving,
  onEdit,
  onCancel,
  onSubmit,
}: ProfileTabProps) {
  return (
    <div className="border border-line bg-white p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h2 className="font-serif text-2xl tracking-tight">Personal Details</h2>
          <p className="text-sm text-ink/60 mt-0.5">Manage your personal information and contact details.</p>
        </div>
        {!editingProfile && (
          <button type="button" onClick={onEdit} className="btn text-xs uppercase tracking-wider px-4 py-2">
            Edit Profile
          </button>
        )}
      </div>

      {profileMessage && (
        <div className={`mt-6 flex items-center gap-3 p-4 text-sm ${profileMessage.type === "success"
          ? "bg-forest/10 border border-forest/30 text-forest"
          : "bg-ember/10 border border-ember/30 text-ember"
          }`}>
          {profileMessage.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{profileMessage.text}</span>
        </div>
      )}

      {editingProfile ? (
        <form onSubmit={onSubmit} className="mt-6 grid gap-5 max-w-xl">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink/75 mb-1.5">Full Name</label>
              <input type="text" name="name" defaultValue={currentUser?.name || ""} required className="w-full border border-line bg-paper px-3.5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-forest" />
              {profileErrors.name && <p className="mt-1 text-xs text-ember">{profileErrors.name}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink/75 mb-1.5">Preferred Name</label>
              <input type="text" name="preferredName" defaultValue={currentUser?.preferredName || ""} placeholder="e.g. Alex" className="w-full border border-line bg-paper px-3.5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-forest" />
              {profileErrors.preferredName && <p className="mt-1 text-xs text-ember">{profileErrors.preferredName}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink/75 mb-1.5">Phone Number</label>
              <input type="tel" name="phone" defaultValue={currentUser?.phone || ""} placeholder="e.g. +61 412 345 678" className="w-full border border-line bg-paper px-3.5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-forest" />
              {profileErrors.phone && <p className="mt-1 text-xs text-ember">{profileErrors.phone}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink/75 mb-1.5">Birthday</label>
              <input
                type="date"
                name="birthday"
                defaultValue={currentUser?.birthday ? new Date(currentUser.birthday).toISOString().split("T")[0] : ""}
                className="w-full border border-line bg-paper px-3.5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-forest"
              />
              {profileErrors.birthday && <p className="mt-1 text-xs text-ember">{profileErrors.birthday}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-3">
            <button type="submit" disabled={isSaving} className="btn inline-flex items-center gap-2">
              {isSaving && <Loader2 className="animate-spin" size={16} />}
              <span>Save Changes</span>
            </button>
            <button type="button" onClick={onCancel} className="btn-line">Cancel</button>
          </div>
        </form>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-2">
          <div className="flex items-start gap-3.5">
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-recess text-forest"><UserRound size={20} /></div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">Full Name</p>
              <p className="font-medium text-ink mt-0.5">{currentUser?.name || "Customer"}</p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-recess text-forest"><Mail size={20} /></div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">Email Address</p>
              <p className="font-medium text-ink mt-0.5">{currentUser?.email || "No email"}</p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-recess text-forest"><Phone size={20} /></div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">Phone Number</p>
              <p className="font-medium text-ink mt-0.5">{currentUser?.phone || "Not specified"}</p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-recess text-forest"><Clock size={20} /></div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">Birthday</p>
              <p className="font-medium text-ink mt-0.5">
                {currentUser?.birthday
                  ? new Date(currentUser.birthday).toLocaleDateString("en-AU", { year: "numeric", month: "short", day: "numeric" })
                  : "Not specified"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
