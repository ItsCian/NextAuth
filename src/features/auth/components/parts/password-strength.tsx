import { Check, Circle } from "lucide-react";

import { cn } from "@/lib/utils";

/** Checklist shown under the password field. */
const rules = [
  { label: "8+ characters", test: (p: string) => p.length >= 8 },
  {
    label: "Upper & lowercase",
    test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p),
  },
  { label: "A number", test: (p: string) => /\d/.test(p) },
  { label: "A symbol", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

/** Weak, medium and strong, with their colors. Indexed by `getLevel`. */
const levels = [
  { label: "Weak", bar: "bg-red-500", text: "text-red-600 dark:text-red-400" },
  {
    label: "Medium",
    bar: "bg-orange-500",
    text: "text-orange-600 dark:text-orange-400",
  },
  {
    label: "Strong",
    bar: "bg-green-500",
    text: "text-green-600 dark:text-green-400",
  },
];

// Predictable passwords stay weak even if they tick the boxes.
const COMMON =
  /password|passw0rd|123456|qwerty|azerty|letmein|welcome|(.)\1{3}/i;

/** 0 = weak, 1 = medium, 2 = strong */
function getLevel(password: string) {
  if (password.length < 8 || COMMON.test(password)) return 0;
  const passed = rules.filter((rule) => rule.test(password)).length;
  // A long passphrase is strong even without symbols or digits.
  if (password.length >= 16 || (password.length >= 12 && passed >= 3)) return 2;
  return passed >= 3 ? 1 : 0;
}

/**
 * Strength meter and rule checklist for a new password. It is guidance only:
 * it doesn't block submitting.
 *
 * @param password - The password being typed. Nothing is filled while empty.
 * @param id - Lets the input point at it with `aria-describedby`.
 */
export function PasswordStrength({
  password,
  id,
}: {
  password: string;
  id?: string;
}) {
  const level = password ? getLevel(password) : -1;
  const current = levels[level];

  return (
    <div id={id} className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <div className="grid flex-1 grid-cols-3 gap-1.5" aria-hidden="true">
          {levels.map((item, index) => (
            <div
              key={item.label}
              className="h-1.5 overflow-hidden rounded-full bg-muted"
            >
              <div
                className={cn(
                  "h-full origin-left rounded-full transition-all duration-300 motion-reduce:transition-none",
                  current?.bar,
                  index <= level ? "scale-x-100" : "scale-x-0",
                )}
              />
            </div>
          ))}
        </div>
        <span
          aria-live="polite"
          className={cn("w-14 text-right text-xs font-medium", current?.text)}
        >
          <span className="sr-only">Password strength: </span>
          {current?.label}
        </span>
      </div>

      <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
        {rules.map((rule) => {
          const met = rule.test(password);
          const Icon = met ? Check : Circle;
          return (
            <li
              key={rule.label}
              className={cn(
                "flex items-center gap-1.5 text-xs transition-colors",
                met
                  ? "text-green-600 dark:text-green-400"
                  : "text-muted-foreground",
              )}
            >
              <Icon className="size-3 shrink-0" aria-hidden="true" />
              {rule.label}
              <span className="sr-only">{met ? " (met)" : " (not met)"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
