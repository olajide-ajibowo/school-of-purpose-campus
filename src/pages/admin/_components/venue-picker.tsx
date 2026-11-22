import { Input } from "@/components/ui/input.tsx";
import { cn } from "@/lib/utils.ts";

type Props = {
  link: string;
  onLinkChange: (v: string) => void;
  className?: string;
};

// Classes run on an outside meeting link (Zoom, Google Meet, etc.).
export default function VenuePicker({ link, onLinkChange, className }: Props) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="text-sm font-medium">Meeting link (Zoom, Google Meet, YouTube Live...)</span>
      <Input
        required
        type="url"
        inputMode="url"
        placeholder="https://zoom.us/j/123456789"
        value={link}
        onChange={(e) => onLinkChange(e.target.value)}
      />
    </label>
  );
}
