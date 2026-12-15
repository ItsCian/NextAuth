"use client";

import { Building2, CircleCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { FieldDescription, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { AuthCard } from "@/features/auth/components/parts/auth-card";
import {
  FormAlert,
  FormHeader,
} from "@/features/auth/components/parts/form-parts";
import {
  invitationActions,
  primaryRole,
  ROLE_INFO,
} from "@/features/organizations/api/organizations";
import { authClient } from "@/lib/auth/client";
import { withRedirect } from "@/lib/auth/redirect";

/** The invitation details the page shows. */
interface InvitationDetails {
  organizationName: string;
  inviterEmail: string;
  role: string;
}

/** Same size and look as the page's own loading state, so nothing jumps. */
export function AcceptInvitationFallback() {
  return (
    <AuthCard>
      <div className="flex justify-center p-6 py-12 md:p-8 md:py-12">
        <Spinner />
      </div>
    </AuthCard>
  );
}

/**
 * Where an invitation link lands. Logged-out visitors are sent to log in or
 * sign up and brought back; signed-in users see the invitation and accept
 * or decline it. Only the invited email address can open it.
 */
export function AcceptInvitation({
  params,
}: {
  /** The route params, still a promise: read here, inside `<Suspense>`. */
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = use(params);
  const { data: session, isPending } = authClient.useSession();
  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"accept" | "reject" | null>(null);
  const [declined, setDeclined] = useState(false);
  const userId = session?.user.id;
  const here = `/accept-invitation/${id}`;

  // Load the invitation once signed in, again after switching account.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setInvitation(null);
    setLoadError(null);
    invitationActions
      .get(id)
      .then((data) => {
        if (!cancelled)
          setInvitation({
            organizationName: data.organizationName,
            inviterEmail: data.inviterEmail,
            role: data.role,
          });
      })
      .catch((err: unknown) => {
        if (!cancelled)
          setLoadError(
            err instanceof Error
              ? err.message
              : "This invitation is no longer valid.",
          );
      });
    return () => {
      cancelled = true;
    };
  }, [id, userId]);

  /**
   * Accepts or declines, showing any error.
   *
   * @param kind - Which button shows the spinner.
   */
  async function respond(kind: "accept" | "reject") {
    setActionError(null);
    setBusy(kind);
    try {
      if (kind === "accept") {
        await invitationActions.accept(id);
        router.push("/dashboard");
        return;
      }
      await invitationActions.reject(id);
      setDeclined(true);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setBusy(null);
    }
  }

  let content: React.ReactNode;

  if (isPending || (session && !invitation && !loadError)) {
    content = (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  } else if (!session) {
    content = (
      <FieldGroup className="gap-4">
        <FormHeader
          title="You've been invited"
          description="Log in or create an account with the email address this invitation was sent to."
        />
        <a href={withRedirect("/login", here)} className={buttonVariants()}>
          Log in
        </a>
        <a
          href={withRedirect("/signup", here)}
          className={buttonVariants({ variant: "outline" })}
        >
          Create an account
        </a>
      </FieldGroup>
    );
  } else if (loadError) {
    content = (
      <FieldGroup className="gap-4">
        <FormHeader
          title="Invitation unavailable"
          description={`You're signed in as ${session.user.email}.`}
        />
        <FormAlert title="Can't open this invitation" message={loadError} />
        <FieldDescription className="text-center">
          If it was sent to another email, add that account and come back.
        </FieldDescription>
        <a
          href={withRedirect("/login", here)}
          className={buttonVariants({ variant: "outline" })}
        >
          Log in with another account
        </a>
        <a href="/dashboard" className={buttonVariants({ variant: "ghost" })}>
          Go to dashboard
        </a>
      </FieldGroup>
    );
  } else if (declined) {
    content = (
      <FieldGroup className="items-center gap-4 py-8">
        <CircleCheck
          aria-hidden="true"
          className="size-12 text-muted-foreground"
        />
        <FormHeader
          title="Invitation declined"
          description={`You won't join ${invitation?.organizationName}.`}
        />
        <a
          href="/dashboard"
          className={buttonVariants({ className: "w-full" })}
        >
          Go to dashboard
        </a>
      </FieldGroup>
    );
  } else if (invitation) {
    content = (
      <FieldGroup className="gap-4">
        <div className="flex justify-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
            <Building2 aria-hidden="true" className="size-6" />
          </div>
        </div>
        <FormHeader
          title={`Join ${invitation.organizationName}`}
          description={`${invitation.inviterEmail} invited you to join as ${ROLE_INFO[primaryRole(invitation.role)].label.toLowerCase()}.`}
        />
        <FormAlert title="Something went wrong" message={actionError} />
        <Button
          type="button"
          onClick={() => respond("accept")}
          disabled={busy !== null}
        >
          {busy === "accept" && <Spinner />}
          {busy === "accept" ? "Joining..." : "Accept invitation"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => respond("reject")}
          disabled={busy !== null}
        >
          {busy === "reject" && <Spinner />}
          Decline
        </Button>
      </FieldGroup>
    );
  }

  return (
    <AuthCard>
      <div className="p-6 md:p-8">{content}</div>
    </AuthCard>
  );
}
