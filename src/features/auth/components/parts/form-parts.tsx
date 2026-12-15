import { CircleAlert } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/** Centered title and description at the top of an auth form. */
export function FormHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-sm text-balance wrap-break-word text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

/**
 * Error banner for a form. Renders nothing while `message` is empty, so it
 * can stay in the markup.
 */
export function FormAlert({
  title,
  message,
}: {
  title: string;
  message?: string | null;
}) {
  if (!message) return null;

  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
