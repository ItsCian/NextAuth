import type { ComponentProps } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface UserAvatarProps
  extends Pick<ComponentProps<typeof Avatar>, "size" | "className"> {
  /** The user's display name, used for the initials. */
  name: string;
  /** Profile picture URL. Initials are shown when it is missing or fails to load. */
  image?: string | null;
}

/**
 * Up to two initials from a name, for when there is no profile picture.
 *
 * @example getInitials("Jane Doe") // "JD"
 * @example getInitials("jane") // "J"
 */
export function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase() || "?";
}

/** A user's profile picture, falling back to their initials. */
export function UserAvatar({ name, image, size, className }: UserAvatarProps) {
  return (
    <Avatar size={size} className={className}>
      {image && <AvatarImage src={image} alt="" />}
      <AvatarFallback>{getInitials(name)}</AvatarFallback>
    </Avatar>
  );
}
