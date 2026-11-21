"use client";

import Link from "next/link";
import { MapPin, Calendar, Users, Clock } from "lucide-react";
import { VerifiedBadge } from "./VerifiedBadge";
import { formatDate, formatTime, cn, formatMiles, spotsText } from "@/lib/utils";

interface OpportunityCardProps {
  id: string;
  title: string;
  organizationName: string;
  city?: string | null;
  state?: string | null;
  startDate?: Date | string | null;
  startTime?: string | null;
  endTime?: string | null;
  spotsAvailable?: number;
  spotsFilled?: number;
  categories?: string[];
  matchScore?: number | null;
  matchReasons?: string[];
  distance?: number | null;
  isRemote?: boolean;
  verificationStatus?: string | null;
}

export function OpportunityCard({
  id,
  title,
  organizationName,
  city,
  state,
  startDate,
  startTime,
  endTime,
  spotsAvailable = 0,
  spotsFilled = 0,
  categories = [],
  matchScore,
  matchReasons = [],
  distance,
  isRemote,
  verificationStatus,
}: OpportunityCardProps) {
  const spotsLeft = spotsAvailable - spotsFilled;
  const matchClass =
    matchScore == null
      ? ""
      : matchScore >= 80
      ? "match-high"
      : matchScore >= 60
      ? "match-medium"
      : "match-low";

  return (
    <Link
      href={`/opportunities/${id}`}
      className="card group flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-brand-200"
    >
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-semibold text-slate-900 group-hover:text-brand-700">
              {title}
            </h3>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-slate-500">
              {organizationName}
              <VerifiedBadge status={verificationStatus} />
            </p>
          </div>
          {matchScore != null && (
            <span className="relative inline-flex h-14 w-14 shrink-0 items-center justify-center" title={`${matchScore}% AI match`}>
              <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90" aria-hidden="true">
                <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3" className="stroke-slate-200" />
                <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3" strokeLinecap="round"
                  strokeDasharray={`${Math.min(100, Math.max(0, matchScore)) * 0.974} 100`}
                  className={matchScore >= 80 ? "stroke-violet-600" : matchScore >= 60 ? "stroke-fuchsia-400" : "stroke-slate-400"} />
              </svg>
              <span className="absolute text-xs font-bold text-slate-800">{Math.round(matchScore)}%</span>
              <span className="sr-only">AI match</span>
              <span className="ai-chip absolute -bottom-2 px-1.5 py-0 text-[9px]" aria-hidden="true">AI</span>
            </span>
          )}
        </div>

        {matchReasons.length > 0 && (
          <ul className="mb-3 space-y-1">
            {matchReasons.slice(0, 3).map((reason, i) => (
              <li key={i} className="flex items-start gap-1.5 text-xs text-slate-600">
                <span className="mt-0.5 text-brand-500">✓</span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto space-y-1.5 text-sm text-slate-500">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>
              {isRemote
                ? "Remote"
                : [city, state].filter(Boolean).join(", ") || "Location TBD"}
              {distance != null && !isRemote && (
                <span className="text-slate-400"> · {formatMiles(distance)}</span>
              )}
            </span>
          </div>
          {startDate && (
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>
                {formatDate(startDate)}
                {startTime && ` · ${formatTime(startTime)}`}
                {endTime && `–${formatTime(endTime)}`}
              </span>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 shrink-0" />
            <span>
              {spotsLeft > 0 ? spotsText(spotsLeft) : "Full"}
            </span>
          </div>
        </div>

        {categories.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {categories.slice(0, 3).map((cat) => (
              <span
                key={cat}
                className="badge bg-slate-100 text-slate-600"
              >
                {cat}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
