import { Field, FieldLabel } from "@/components/ui/field";

interface TrustDeviceFieldProps {
  /** Unique id for the checkbox, so the label stays linked to it. */
  id: string;
  /** Whether the box is ticked. */
  checked: boolean;
  /** Called with the new value when the box is ticked or unticked. */
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}

/**
 * "Trust this device" checkbox for the two-factor step of logging in.
 * When ticked, this browser skips the second factor for 30 days
 * (Better Auth's `trustDeviceMaxAge` default).
 */
export function TrustDeviceField({
  id,
  checked,
  onCheckedChange,
  disabled,
}: TrustDeviceFieldProps) {
  return (
    <Field orientation="horizontal" className="gap-2">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onCheckedChange(event.target.checked)}
        className="size-4 shrink-0 accent-primary"
      />
      <FieldLabel htmlFor={id} className="font-normal">
        Trust this device for 30 days
      </FieldLabel>
    </Field>
  );
}
