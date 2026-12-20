import { PUBLIC_AGE } from "@/lib/age";

type AgeProps = {
  className?: string;
};

export function Age({ className }: AgeProps) {
  return (
    <span className={className} data-testid="age">
      {PUBLIC_AGE}
    </span>
  );
}
