import React from "react";

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

interface UserAvatarProps {
  name: string;
  avatarColor?: string;
  avatarUrl?: string | null;
  sizeClass?: string;
  textClass?: string;
}

export function UserAvatar({
  name,
  avatarColor = "bg-blue-600",
  avatarUrl,
  sizeClass = "h-8 w-8",
  textClass = "text-xs",
}: UserAvatarProps) {
  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name}
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/15`}
      />
    );
  }

  return (
    <span
      className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-full ${textClass} font-bold text-white ${avatarColor}`}
    >
      {getInitials(name)}
    </span>
  );
}
