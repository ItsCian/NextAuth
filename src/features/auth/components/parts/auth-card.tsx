import Image from "next/image";
import type { ComponentProps, ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { FieldDescription } from "@/components/ui/field";
import { cn } from "@/lib/utils";

interface AuthCardProps extends ComponentProps<"div"> {
  /** The form, shown in the left column. */
  children: ReactNode;
}

/**
 * Frame shared by every auth screen: the form on the left, a picture on the
 * right from medium screens up, and the terms notice below.
 */
export function AuthCard({ children, className, ...props }: AuthCardProps) {
  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden p-0">
        <div className="grid md:grid-cols-2">
          <div className="min-w-0">{children}</div>
          <div className="relative hidden bg-muted md:block">
            <Image
              src="/placeholder.svg"
              alt=""
              fill
              priority
              sizes="(max-width: 768px) 0px, 448px"
              className="object-cover dark:brightness-[0.2] dark:grayscale"
            />
          </div>
        </div>
      </Card>
      <FieldDescription className="px-6 text-center text-balance">
        By continuing, you agree to our <a href="/terms">Terms of Service</a>{" "}
        and <a href="/privacy">Privacy Policy</a>.
      </FieldDescription>
    </div>
  );
}
