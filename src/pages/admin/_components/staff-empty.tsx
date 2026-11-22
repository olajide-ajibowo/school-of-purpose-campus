import type { LucideIcon } from "lucide-react";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";

type Props = { icon: LucideIcon; title: string; description?: string };

// One calm, consistent "all clear" panel for every staff section.
export default function StaffEmpty({ icon: Icon, title, description }: Props) {
  return (
    <Empty className="rounded-2xl border border-dashed bg-card/50 py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon"><Icon /></EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
    </Empty>
  );
}
