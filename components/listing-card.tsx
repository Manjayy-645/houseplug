"use client";

import Link from "next/link";
import { sharingEligible, advertisedFirstPaymentEstimate, INCOMPLETE_COST_DISCLOSURE } from "@/lib/housing";
import Image from "next/image";
import {
  BadgeCheck,
  Heart,
  MapPin,
  Star,
  Flame,
  GraduationCap,
  Users,
  Play,
} from "lucide-react";
import { formatDistance, formatNaira, formatRoomType } from "@/lib/utils";
import {
  streamableVideoUrl,
  getSafariCompatibleVideoUrl,
  getVideoPosterUrl,
} from "@/lib/cloudinary";
import { UNIVERSITIES } from "@/lib/constants";
import { UniversityLogo } from "@/components/university-logo";
import SaveButton from "@/components/listing/save-button";
import ShareButton from "@/components/listing/share-button";
import type { Listing } from "@/types";

type ListingCardProps = {
  listing: Listing;
  index?: number;
};

export function ListingCard({ listing, index = 1 }: ListingCardProps) {
  const photo = listing.photos?.[0];
  const videoUrl = listing.video_url;
  const isVerified = listing.landlord?.verification_status === "verified";
  const isFeatured = listing.is_featured;
  const advertisedPaymentEstimate = advertisedFirstPaymentEstimate(listing);

  const reviews = listing.reviews ?? [];
  const reviewCount = reviews.length;
  const averageRating =
    reviewCount > 0
      ? reviews.reduce((sum, review) => sum + (review.rating || 0), 0) /
        reviewCount
      : 0;
  const landlordName =
    (listing.landlord as any)?.full_name ?? "Property advertiser";
  const university = UNIVERSITIES.find((u) => u.id === listing.university);

  return (
    <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all group cursor-pointer border border-gray-100">
      <Link
        href={`/listing/${listing.id}`}
        className="block relative aspect-[16/9] overflow-hidden"
      >
        {photo ? (
          index === 0 ? (
            <img
              src={photo}
              alt={listing.title}
              loading="eager"
              className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <img
              src={photo}
              alt={listing.title}
              loading="lazy"
              className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
            />
          )
        ) : videoUrl ? (
          <>
            <img
              src={getVideoPosterUrl(videoUrl, 640)}
              alt={listing.title}
              loading="lazy"
              className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="rounded-full bg-black/60 p-3 shadow-lg">
                <Play className="h-5 w-5 fill-white text-white" />
              </div>
            </div>
          </>
        ) : (
          <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-600">
            <span className="text-sm font-medium">No image available</span>
          </div>
        )}
        <div className="absolute top-4 left-4 flex flex-wrap gap-2 z-10">
          <span className="bg-white/90 backdrop-blur px-3 py-1 rounded-sm text-[10px] font-bold uppercase text-primary">
            {formatRoomType(listing.room_type)}
          </span>
          {isFeatured && (
            <span className="inline-flex items-center gap-1 bg-[#F59E0B] text-gray-900 px-2 py-0.5 rounded-full text-xs font-medium">
              <Star className="h-3 w-3 fill-current" /> Sponsored
            </span>
          )}
          {listing.is_urgent && (
            <span className="inline-flex items-center gap-1 bg-red-500 text-white px-2 py-0.5 rounded-full text-xs font-medium">
              <Flame className="h-3 w-3" /> Urgent
            </span>
          )}
          {listing.landlord?.role === "agent" && (
            <span className="inline-flex items-center gap-1 bg-blue-700 text-white text-[10px] font-bold uppercase px-2 py-0.5 rounded">
              <Users className="w-2.5 h-2.5" /> Agent
            </span>
          )}
          {(listing.views_count || 0) >= 50 ? (
            <span className="inline-flex items-center gap-1 bg-[#F59E0B] text-gray-900 px-2.5 py-0.5 rounded-xl text-[10px] font-bold shadow-sm">
              <Flame className="h-3 w-3" /> Recorded views
            </span>
          ) : (listing.views_count || 0) >= 20 ? (
            <span className="inline-flex items-center gap-1 bg-white/90 backdrop-blur text-gray-800 px-2.5 py-0.5 rounded-xl text-[10px] font-bold shadow-sm border border-gray-100">
              <Flame className="h-3 w-3 text-[#F59E0B]" />{" "}
              {Math.floor((listing.views_count || 0) / 5) * 5}+ views
            </span>
          ) : null}
        </div>
        <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
          <SaveButton
            listingId={listing.id}
            initialSaved={listing.is_saved || false}
          />
          <ShareButton
            title={listing.title}
            url={
              typeof window !== "undefined"
                ? `${window.location.origin}/listing/${listing.id}`
                : `/listing/${listing.id}`
            }
          />
        </div>
      </Link>

      <div className="p-5">
        <Link href={`/listing/${listing.id}`} className="block">
          <div className="flex justify-between items-start mb-1 gap-2">
            <h3 className="font-title-md text-primary flex-1">
              {formatNaira(listing.price_yearly)}{" "}
              <span className="text-gray-600 text-xs font-normal">listed rent</span>
            </h3>
            {isVerified && (
              <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase flex items-center gap-1 shrink-0">
                <BadgeCheck className="h-3 w-3" />
                Advertiser identity checked
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-gray-900 line-clamp-2 mt-2">{listing.title}</p>
          <p className="text-xs text-gray-600">
            {listing.price_basis === "per_bed" ? "Per bed" : listing.price_basis === "per_room" ? "Per room" : listing.price_basis === "per_unit" ? "Whole unit" : "Price basis unconfirmed"}
            {listing.rent_term_months ? ` · ${listing.rent_term_months} months` : " · term unconfirmed"}
          </p>
          {sharingEligible(listing) && (
            <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1 mb-2">
              <Users className="w-3 h-3 text-[#F59E0B] shrink-0" />
              <span>
                Split: ~{formatNaira(Math.round(listing.price_yearly / 2))}/yr
                each
              </span>
            </p>
          )}
          <p className="text-xs text-gray-600">
            Advertised first-payment estimate:{" "}
            {advertisedPaymentEstimate === null
              ? "not available"
              : formatNaira(advertisedPaymentEstimate)}
          </p>
          {advertisedPaymentEstimate === null && <p className="text-xs text-amber-900">{INCOMPLETE_COST_DISCLOSURE}</p>}
          <p className="text-xs text-gray-600">
            Agent availability update:{" "}
            {listing.last_confirmed_at
              ? new Date(listing.last_confirmed_at).toLocaleDateString("en-NG")
              : "not recorded"}
          </p>
        </Link>

        <Link
          href={`/listing/${listing.id}`}
          className="inline-flex min-h-12 items-center underline font-semibold text-primary"
        >
          View Room Details
        </Link>
        <div className="flex flex-col gap-1 mb-4">
          <p className="text-gray-500 text-sm flex items-center gap-1">
            <MapPin className="h-4 w-4" />
            {listing.area}
          </p>
          <span className="inline-flex items-center gap-1 text-xs text-gray-500 ml-5">
            {university ? (
              <UniversityLogo university={university} size={16} />
            ) : (
              <GraduationCap className="h-3.5 w-3.5" />
            )}
            {university?.shortName ?? "Near Campus"}
          </span>
        </div>

        <div className="flex justify-between items-center pt-4 border-t border-gray-50">
          <div className="flex flex-col">
            <span className="text-gray-500 text-[10px] font-medium truncate max-w-[150px]">
              {landlordName}
            </span>
          </div>
          <div className="flex flex-col items-end">
            {reviewCount > 0 && (
              <div className="flex items-center gap-1 mt-0.5">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                <span className="text-[10px] font-bold text-gray-700">
                  {averageRating.toFixed(1)}
                </span>
                <span className="text-[10px] text-gray-500">
                  • {reviewCount}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
