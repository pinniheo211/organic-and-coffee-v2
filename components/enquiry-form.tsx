"use client";

import { useId, useState, type FormEvent } from "react";
import { email } from "@/lib/site";
import { useSubmitEnquiryMutation } from "@/store/order";
import { Loader2, CheckCircle2 } from "lucide-react";

type EnquiryFormProps = {
  intent: "supply" | "visit";
};

export function EnquiryForm({ intent }: EnquiryFormProps) {
  const base = useId();
  const [noted, setNoted] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const supply = intent === "supply";

  const enquiryMutation = useSubmitEnquiryMutation();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "");
    const emailValue = String(data.get("email") ?? "");
    const phone = String(data.get("phone") ?? "").trim();
    const business = supply ? String(data.get("business") ?? "").trim() : "";
    const messageContent = String(data.get("message") ?? "");

    try {
      await enquiryMutation.mutateAsync({
        intent: supply ? "supply" : "general",
        name,
        business: supply && business ? business : null,
        email: emailValue,
        phone: phone || null,
        message: messageContent,
      });
      setSubmitted(true);
    } catch {
      // Fallback to mailto if backend endpoint is unavailable
      const lines = [
        `Name: ${name}`,
        supply && business ? `Business: ${business}` : null,
        `Email: ${emailValue}`,
        phone ? `Phone: ${phone}` : null,
        "",
        messageContent,
      ].filter((line): line is string => line !== null);

      const subject = encodeURIComponent(
        supply ? "Regular order enquiry" : "Message for the Organic Market",
      );
      const body = encodeURIComponent(lines.join("\n"));
      setNoted(true);
      window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    }
  }

  return (
    <form onSubmit={onSubmit} className="enquiry-form max-w-3xl" noValidate={false}>
      <div className="enquiry-form-fields grid gap-x-6 gap-y-5 md:grid-cols-2">
        <Field id={`${base}-name`} label="Your name" name="name" autoComplete="name" required />
        {supply ? (
          <Field
            id={`${base}-business`}
            label="Business"
            name="business"
            autoComplete="organization"
            required
          />
        ) : null}
        <Field
          id={`${base}-email`}
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
        <Field id={`${base}-phone`} label="Phone" name="phone" type="tel" autoComplete="tel" />
      </div>
      <div className="enquiry-field mt-6">
        <label htmlFor={`${base}-message`} className="enquiry-label">
          {supply ? "What you need, and how often" : "Message"}
          <span className="enquiry-required" aria-hidden="true">
            Required
          </span>
        </label>
        <textarea
          id={`${base}-message`}
          name="message"
          required
          rows={6}
          className="input enquiry-control"
        />
      </div>
      <div className="enquiry-form-footer mt-6">
        <button
          className="btn enquiry-submit inline-flex items-center gap-2"
          type="submit"
          disabled={enquiryMutation.isPending}
        >
          {enquiryMutation.isPending ? (
            <>
              <Loader2 className="animate-spin" size={18} />
              <span>Sending enquiry...</span>
            </>
          ) : (
            <span>{supply ? "Send order enquiry" : "Send message"}</span>
          )}
        </button>
        {submitted ? (
          <p className="mt-3 flex items-center gap-2 text-sm text-forest" role="status">
            <CheckCircle2 size={18} />
            <span>Thank you! Your demo enquiry is saved in this browser; it has not been sent to the team.</span>
          </p>
        ) : (
          <p className="enquiry-form-note" role="status">
            {noted
              ? `If your email app did not open, write directly to ${email}.`
              : `Demo only: submitting saves this message in your browser.`}
          </p>
        )}
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  name,
  type = "text",
  autoComplete,
  required = false,
}: {
  id: string;
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  return (
    <div className="enquiry-field">
      <label htmlFor={id} className="enquiry-label">
        {label}
        {required ? (
          <span className="enquiry-required" aria-hidden="true">
            Required
          </span>
        ) : null}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        className="input enquiry-control"
      />
    </div>
  );
}
