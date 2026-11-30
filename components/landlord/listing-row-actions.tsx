"use client";

import { useState } from "react";
import Link from "next/link";
import { MoreHorizontal, Pencil, Loader2, Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { deleteListing } from "@/app/actions";

type ListingRowActionsProps = {
  listingId: string;
  status: string;
  landlordId: string;
};

export function ListingRowActions({
  listingId,
  status,
  landlordId,
}: ListingRowActionsProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  const toggleAvailability = async () => {
    if (isToggling) return;
    const newStatus = status === "active" ? "unavailable" : "active";
    if (newStatus === "active" && !window.confirm("Confirm you checked this room's availability with the advertiser today. This records availability for 14 days; it does not verify rent or fees.")) return;
    setIsToggling(true);
    try {
      const response = await fetch(
        `/api/landlord/listings/${listingId}/availability`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ available: newStatus === "active" }),
        },
      );
      if (!response.ok)
        throw new Error(
          "Could not update availability; the listing may need review",
        );
      router.refresh();
    } catch (error: any) {
      console.error("Error updating availability:", error);
      alert(error.message || "Failed to update listing. Please try again.");
    } finally {
      setIsToggling(false);
    }
  };

  const onDelete = async () => {
    if (isDeleting) return;
    const confirmed = window.confirm("Delete this listing permanently?");
    if (!confirmed) return;

    setIsDeleting(true);
    try {
      // Server action removes stored photos + video before dropping the row.
      const result = await deleteListing(listingId);
      if (result?.error) throw new Error(result.error);
      router.refresh();
    } catch (error: any) {
      console.error("Error deleting listing:", error);
      alert(error.message || "Failed to delete listing. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex items-center justify-end gap-2">
      {status === "active" && (
        <button
          disabled={isToggling}
          onClick={async () => {
            if (!window.confirm("Confirm you checked this room's availability with the advertiser today. This records availability for 14 days; it does not verify rent or fees.")) return;
            setIsToggling(true);
            try {
              const r = await fetch(
                `/api/landlord/listings/${listingId}/availability`,
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ available: true }),
                },
              );
              if (!r.ok) throw Error("Review required");
              router.refresh();
            } catch {
              alert("Could not reconfirm availability");
            } finally {
              setIsToggling(false);
            }
          }}
          className="border rounded-lg p-3 text-xs"
        >
          Confirm availability (14 days)
        </button>
      )}
      {/* Availability toggle — freely switch between active and unavailable */}
      {status === "active" && (
        <button
          type="button"
          onClick={toggleAvailability}
          disabled={isToggling}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-all disabled:opacity-50"
        >
          {isToggling ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <EyeOff className="h-3.5 w-3.5" />
          )}
          Mark Unavailable
        </button>
      )}
      {status === "unavailable" && (
        <button
          type="button"
          onClick={toggleAvailability}
          disabled={isToggling}
          className="flex items-center gap-1.5 rounded-lg border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-100 transition-all disabled:opacity-50"
        >
          {isToggling ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Eye className="h-3.5 w-3.5" />
          )}
          Mark Available
        </button>
      )}

      <Link
        href={`/listing/${listingId}`}
        className="rounded-md p-2 text-gray-600 hover:bg-gray-100 hover:text-gray-900"
        aria-label="View listing"
      >
        <Eye className="h-4 w-4" />
      </Link>
      <Link
        href={`/landlord/listings/${listingId}/edit`}
        className="rounded-md p-2 text-gray-600 hover:bg-gray-100 hover:text-gray-900"
        aria-label="Edit listing"
      >
        <Pencil className="h-4 w-4" />
      </Link>
      <details className="relative">
        <summary className="list-none rounded-md p-2 text-gray-600 hover:cursor-pointer hover:bg-gray-100 hover:text-gray-900">
          <MoreHorizontal className="h-4 w-4" />
        </summary>
        <div className="absolute right-0 z-10 mt-1 w-40 rounded-md border border-gray-200 bg-white p-1 shadow-lg">
          <button
            type="button"
            onClick={onDelete}
            disabled={isDeleting}
            className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            {isDeleting ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
            Delete
          </button>
        </div>
      </details>
    </div>
  );
}
