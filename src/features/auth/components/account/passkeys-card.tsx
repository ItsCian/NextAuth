"use client";

import { KeyRound, Pencil, Plus, Trash2 } from "lucide-react";
import { type FormEvent, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  type PasskeyItem,
  supportsPasskeys,
} from "@/features/auth/api/passkeys";
import {
  FormAlert,
  FormHeader,
} from "@/features/auth/components/parts/form-parts";
import { cn } from "@/lib/utils";

interface PasskeysCardProps {
  /** The signed-in user's passkeys. */
  passkeys: PasskeyItem[];
  /** True while the list is first loading. */
  isLoading: boolean;
  /** Message to show when the list could not be loaded. */
  loadError?: string | null;
  /** Create a passkey on this device. Resolves `false` if the prompt was closed. */
  onAdd: (name: string) => Promise<boolean>;
  /** Rename a passkey. Throw an `Error` to show its message. */
  onRename: (id: string, name: string) => Promise<void>;
  /** Delete a passkey. Throw an `Error` to show its message. */
  onRemove: (id: string) => Promise<void>;
  /** Name given to a new passkey, such as "Mac". */
  getDefaultName: () => string;
  className?: string;
}

/** Longest passkey name accepted, so names fit on one line. */
const MAX_NAME_LENGTH = 50;

/** Formats the "Added" date in the user's locale, e.g. "Dec 14, 2026". */
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

/** Support never changes while the page is open, so there is nothing to subscribe to. */
const subscribe = () => () => {};

/**
 * Passkeys on the account: list, add, rename and remove.
 * Removing the last passkey is safe: the password still works.
 */
export function PasskeysCard({
  passkeys,
  isLoading,
  loadError,
  onAdd,
  onRename,
  onRemove,
  getDefaultName,
  className,
}: PasskeysCardProps) {
  // The server can't know the browser, so it assumes support and the client corrects it.
  const supported = useSyncExternalStore(
    subscribe,
    supportsPasskeys,
    () => true,
  );
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd() {
    setError(null);
    setIsAdding(true);
    try {
      await onAdd(getDefaultName());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add a passkey.");
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <Card className={cn("w-full max-w-md p-6 md:p-8", className)}>
      <FieldGroup className="gap-4">
        <FormHeader
          title="Passkeys"
          description="Log in with your fingerprint, face or screen lock instead of your password."
        />

        <FormAlert title="Something went wrong" message={error ?? loadError} />

        {isLoading ? (
          <div className="flex justify-center py-4">
            <Spinner />
          </div>
        ) : passkeys.length > 0 ? (
          <ul className="divide-y rounded-md border">
            {passkeys.map((passkey) => (
              <PasskeyRow
                key={passkey.id}
                passkey={passkey}
                onRename={onRename}
                onRemove={onRemove}
                onError={setError}
              />
            ))}
          </ul>
        ) : (
          <p className="text-center text-sm text-muted-foreground">
            You haven&apos;t added a passkey yet.
          </p>
        )}

        <Field>
          <Button
            type="button"
            variant="outline"
            onClick={handleAdd}
            disabled={!supported || isAdding || isLoading}
          >
            {isAdding ? <Spinner /> : <Plus aria-hidden="true" />}
            {isAdding ? "Waiting for passkey..." : "Add a passkey"}
          </Button>
          {!supported && (
            <FieldDescription className="text-center">
              This browser doesn&apos;t support passkeys.
            </FieldDescription>
          )}
        </Field>
      </FieldGroup>
    </Card>
  );
}

interface PasskeyRowProps {
  passkey: PasskeyItem;
  onRename: (id: string, name: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  /** Reports a failed action to the card's alert. `null` clears it. */
  onError: (message: string | null) => void;
}

/**
 * One passkey in the list. Renaming happens in place, and removing asks for
 * a second click so a slip can't delete it.
 */
function PasskeyRow({ passkey, onRename, onRemove, onError }: PasskeyRowProps) {
  const [mode, setMode] = useState<"view" | "rename" | "remove">("view");
  const [name, setName] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const label = passkey.name || "Passkey";

  /**
   * Runs an action with a spinner, sending any error to the card.
   *
   * @param action - The rename or remove call.
   */
  async function run(action: () => Promise<void>) {
    onError(null);
    setIsBusy(true);
    try {
      await action();
      setMode("view");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsBusy(false);
    }
  }

  function handleRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = name.trim();
    if (!next || next === passkey.name) {
      setMode("view");
      return;
    }
    void run(() => onRename(passkey.id, next));
  }

  if (mode === "rename") {
    return (
      <li className="p-3">
        <form noValidate onSubmit={handleRename} className="flex gap-2">
          <Input
            aria-label="Passkey name"
            value={name}
            maxLength={MAX_NAME_LENGTH}
            disabled={isBusy}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setMode("view");
            }}
            autoFocus
          />
          <Button type="submit" disabled={isBusy}>
            {isBusy && <Spinner />}
            Save
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setMode("view")}
            disabled={isBusy}
          >
            Cancel
          </Button>
        </form>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-3 p-3">
      <KeyRound
        aria-hidden="true"
        className="size-5 shrink-0 text-muted-foreground"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">
          Added {dateFormat.format(new Date(passkey.createdAt))}
          {" · "}
          {passkey.backedUp ? "Synced" : "This device only"}
        </p>
      </div>

      {mode === "remove" ? (
        <div className="flex gap-1">
          <Button
            type="button"
            size="sm"
            variant="destructive"
            onClick={() => run(() => onRemove(passkey.id))}
            disabled={isBusy}
          >
            {isBusy && <Spinner />}
            Remove
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setMode("view")}
            disabled={isBusy}
          >
            Cancel
          </Button>
        </div>
      ) : (
        <div className="flex gap-1">
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={`Rename ${label}`}
            onClick={() => {
              setName(passkey.name ?? "");
              setMode("rename");
            }}
          >
            <Pencil aria-hidden="true" />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={`Remove ${label}`}
            onClick={() => setMode("remove")}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      )}
    </li>
  );
}
