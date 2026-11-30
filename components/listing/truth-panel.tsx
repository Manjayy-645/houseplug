import { featureFlags } from "@/lib/feature-flags";
import Link from "next/link";
import type { Listing } from "@/types";
import {
  advertisedFirstPaymentEstimate,
  INCOMPLETE_COST_DISCLOSURE,
  sharingEligible,
  verificationLabels,
} from "@/lib/housing";
import { formatNaira } from "@/lib/utils";
export function ListingTruthPanel({ listing }: { listing: Listing }) {
  const total = advertisedFirstPaymentEstimate(listing);
  return (
    <section
      className="rounded-2xl border bg-white p-5 my-4 space-y-3"
      aria-label="Costs and property checks"
    >
      <h2 className="text-xl font-bold">Know the costs before you inspect</h2>
      <p>
        Agent-advertised rent: <strong>{formatNaira(listing.price_yearly)}</strong>
      </p>
      <p>
        Price basis and term: {listing.price_basis === "per_bed" ? "per bed" : listing.price_basis === "per_room" ? "per room" : listing.price_basis === "per_unit" ? "whole unit" : "not yet confirmed"}
        {listing.rent_term_months ? ` · ${listing.rent_term_months} months` : " · term not yet confirmed"}
      </p>
      {(listing.fee_items ?? []).map((f, i) => (
        <p key={i}>
          {f.label}:{" "}
          {f.amount === null ? "not confirmed" : formatNaira(f.amount)} ·{" "}
          {f.refundable ? "refundable" : "non-refundable"} ·{" "}
          {f.mandatory ? "mandatory" : "optional"}
          {f.recipient
            ? ` · paid to ${f.recipient}`
            : " · recipient not confirmed"}
        </p>
      ))}
      <p className="font-bold">
        Advertised first-payment estimate:{" "}
        {total === null ? "not available" : formatNaira(total)}
      </p>
      <p className="text-sm text-amber-900">
        {total === null
          ? INCOMPLETE_COST_DISCLOSURE
          : "This estimate uses advertised amounts. HousePlug does not guarantee the final rental cost or handle payments. Confirm all charges directly with the agent."}
      </p>
      <p>
        Annual renewal rent:{" "}
        {listing.renewal_amount == null
          ? "not yet confirmed"
          : formatNaira(listing.renewal_amount)}
      </p>
      <p>
        Fee disclosure last reviewed on HousePlug:{" "}
        {listing.last_fee_verified_at
          ? new Date(listing.last_fee_verified_at).toLocaleDateString("en-NG")
          : "no review recorded"}
      </p>
      <p className="text-sm">
        Optional inspection charges are separate. Confirm all fees and refund
        terms directly before paying.
      </p>
      <p>
        {sharingEligible(listing)
          ? `Shared occupancy permitted for up to ${listing.occupancy} people.`
          : "Shared occupancy permission not confirmed. No rent split is recommended."}
      </p>
      <p>
        Availability:{" "}
        {listing.last_confirmed_at
          ? `agent updated ${new Date(listing.last_confirmed_at).toLocaleDateString("en-NG")}`
          : "no recent agent update recorded"}
      </p>
      <p>
        Property checks:{" "}
        {verificationLabels(listing).join("; ") ||
          "no current property checks recorded"}
      </p>
      <div className="flex flex-wrap gap-3">
        {featureFlags.housingRequests && (
          <Link
            className="underline py-3"
            href={`/housing-assistance?listing=${listing.id}`}
          >
            Optional housing assistance
          </Link>
        )}
        <Link className="underline py-3" href={`/report?listing=${listing.id}`}>
          Report this listing
        </Link>
        <Link className="underline py-3" href="/safety">
          Safety Guide
        </Link>
      </div>
    </section>
  );
}
