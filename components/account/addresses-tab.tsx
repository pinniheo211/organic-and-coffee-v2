import type { FormEventHandler } from "react";
import { AlertCircle, CheckCircle2, Loader2, MapPin, Plus, Trash2 } from "lucide-react";
import type { CustomerAddress } from "@/store/types/auth";
import type { AccountMessage } from "./types";

export interface AddressesTabProps {
  addresses: CustomerAddress[];
  isLoading: boolean;
  isCreating: boolean;
  isDeleting: boolean;
  showForm: boolean;
  message: AccountMessage | null;
  errors: Record<string, string>;
  onOpenForm: () => void;
  onCancelForm: () => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onDelete: (id: string) => void;
}

export function AddressesTab({
  addresses,
  isLoading,
  isCreating,
  isDeleting,
  showForm,
  message,
  errors,
  onOpenForm,
  onCancelForm,
  onSubmit,
  onDelete,
}: AddressesTabProps) {
  return (
    <div className="border border-line bg-white p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h2 className="font-serif text-2xl tracking-tight">Delivery Addresses</h2>
          <p className="text-sm text-ink/60 mt-0.5">Manage your saved addresses for express checkout.</p>
        </div>
        {!showForm && (
          <button type="button" onClick={onOpenForm} className="btn text-xs uppercase tracking-wider px-4 py-2 inline-flex items-center gap-1.5">
            <Plus size={16} />
            <span>Add Address</span>
          </button>
        )}
      </div>

      {message && (
        <div className={`mt-6 flex items-center gap-3 p-4 text-sm ${message.type === "success"
          ? "bg-forest/10 border border-forest/30 text-forest"
          : "bg-ember/10 border border-ember/30 text-ember"
          }`}>
          {message.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{message.text}</span>
        </div>
      )}

      {showForm && (
        <form onSubmit={onSubmit} className="mt-6 border border-line bg-recess/40 p-5 md:p-6 grid gap-4 max-w-xl">
          <h3 className="font-serif text-lg">New Delivery Address</h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink/75 mb-1">Recipient Name *</label>
              <input type="text" name="recipientName" required className="w-full border border-line bg-white px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-forest" />
              {errors.recipientName && <p className="mt-1 text-xs text-ember">{errors.recipientName}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink/75 mb-1">Phone *</label>
              <input type="tel" name="phone" required className="w-full border border-line bg-white px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-forest" />
              {errors.phone && <p className="mt-1 text-xs text-ember">{errors.phone}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink/75 mb-1">Street Address *</label>
            <input type="text" name="line1" placeholder="e.g. 124 Market Street" required className="w-full border border-line bg-white px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-forest" />
            {errors.line1 && <p className="mt-1 text-xs text-ember">{errors.line1}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink/75 mb-1">Unit / Suite (Optional)</label>
            <input type="text" name="line2" placeholder="e.g. Apt 4B" className="w-full border border-line bg-white px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-forest" />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink/75 mb-1">Suburb *</label>
              <input type="text" name="suburb" required className="w-full border border-line bg-white px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-forest" />
              {errors.suburb && <p className="mt-1 text-xs text-ember">{errors.suburb}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink/75 mb-1">State (e.g. NSW) *</label>
              <input type="text" name="state" maxLength={3} placeholder="NSW" required className="w-full border border-line bg-white px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-forest uppercase" />
              {errors.state && <p className="mt-1 text-xs text-ember">{errors.state}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink/75 mb-1">Postcode *</label>
              <input type="text" name="postcode" pattern="[0-9]{4}" maxLength={4} placeholder="2000" required className="w-full border border-line bg-white px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-forest" />
              {errors.postcode && <p className="mt-1 text-xs text-ember">{errors.postcode}</p>}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-ink/80 pt-1 cursor-pointer">
            <input type="checkbox" name="isDefault" className="accent-forest" />
            <span>Set as default delivery address</span>
          </label>

          <div className="flex items-center gap-3 pt-3">
            <button type="submit" disabled={isCreating} className="btn inline-flex items-center gap-2 text-xs">
              {isCreating && <Loader2 className="animate-spin" size={16} />}
              <span>Save Address</span>
            </button>
            <button type="button" onClick={onCancelForm} className="btn-line text-xs">Cancel</button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="py-16 flex items-center justify-center gap-3 text-ink/60">
          <Loader2 className="animate-spin text-forest" size={24} />
          <span className="font-serif">Loading addresses...</span>
        </div>
      ) : addresses.length === 0 ? (
        <div className="py-16 text-center max-w-md mx-auto">
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-recess text-ink/50"><MapPin size={28} /></div>
          <h3 className="font-serif text-xl mb-2">No saved addresses</h3>
          <p className="text-sm text-ink/65 mb-6">Add a delivery address to speed up your checkout process for grocery orders.</p>
          <button type="button" onClick={onOpenForm} className="btn inline-flex items-center gap-2">
            <Plus size={18} />
            <span>Add Address</span>
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {addresses.map((address) => (
            <div key={address.id} className="border border-line bg-paper p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-serif font-medium text-ink">{address.recipientName}</span>
                  {address.isDefault && <span className="rounded bg-forest/10 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-forest">Default</span>}
                </div>
                <p className="text-sm text-ink/80 leading-relaxed">
                  {address.line1}{address.line2 ? `, ${address.line2}` : ""}<br />
                  {address.suburb}, {address.state} {address.postcode}<br />
                  <span className="text-xs text-ink/60">{address.phone}</span>
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-line/60 flex justify-end">
                <button type="button" onClick={() => onDelete(address.id)} disabled={isDeleting} className="text-xs text-ember hover:underline inline-flex items-center gap-1">
                  <Trash2 size={14} />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
