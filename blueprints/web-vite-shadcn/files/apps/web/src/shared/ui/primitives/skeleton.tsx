// Vendored from shadcn/ui (new-york-v4) at shadcn@4.24.1, commit a3ba5d4. Imports rewritten for the Keel layout.
import { cn } from "../../lib/utils.ts"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-accent", className)}
      {...props}
    />
  )
}

export { Skeleton }
