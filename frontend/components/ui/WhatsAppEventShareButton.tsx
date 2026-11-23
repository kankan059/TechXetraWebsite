"use client";

import { MessageCircle } from "lucide-react";

type WhatsAppEventShareButtonProps = {
  eventTitle: string;
  eventSlugOrId: string;
  compact?: boolean;
};

export default function WhatsAppEventShareButton({
  eventTitle,
  eventSlugOrId,
  compact = false,
}: WhatsAppEventShareButtonProps) {
  const shareEvent = () => {
    const eventUrl = new URL(
      `/events/${encodeURIComponent(eventSlugOrId)}`,
      window.location.origin,
    ).toString();
    const shareText = `Check out ${eventTitle} at TechXetra: ${eventUrl}`;

    window.open(
      `https://wa.me/?text=${encodeURIComponent(shareText)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  return (
    <button
      type="button"
      onClick={shareEvent}
      aria-label={`Share ${eventTitle} on WhatsApp`}
      title="Share on WhatsApp"
      className={
        compact
          ? "rounded-lg border border-emerald-400/20 bg-emerald-400/10 p-1.5 text-emerald-300 hover:bg-emerald-400/20"
          : "inline-flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-2.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-400/20"
      }
    >
      <MessageCircle className="h-3.5 w-3.5" />
      {!compact && <span>Share on WhatsApp</span>}
    </button>
  );
}
