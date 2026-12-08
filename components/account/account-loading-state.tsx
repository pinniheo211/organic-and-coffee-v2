import { Loader2 } from "lucide-react";
import { PageHero } from "@/components/page-hero";

export function AccountLoadingState() {
  return (
    <article>
      <PageHero title="My Account" eyebrow="The Organic Market">
        Loading your account details...
      </PageHero>
      <div className="mx-auto max-w-[56rem] px-5 py-24 flex items-center justify-center gap-3 text-ink/60">
        <Loader2 className="animate-spin text-forest" size={28} />
        <span className="font-serif text-lg">Retrieving profile...</span>
      </div>
    </article>
  );
}
