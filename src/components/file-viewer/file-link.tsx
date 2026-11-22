import type { ComponentProps, MouseEvent } from "react";
import { useFileViewer, type ViewerKind } from "./context.ts";

type Props = Omit<ComponentProps<"a">, "href" | "target"> & { url: string; name: string; fileName?: string; kind?: ViewerKind };

// A normal link (so long-press and "copy link" still work) that opens the file inside the site.
export default function FileLink({ url, name, fileName, kind, onClick, ...rest }: Props) {
  const viewer = useFileViewer();
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    // Let ctrl/cmd-click still open a new tab for people who want one.
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    viewer.open({ url, name, fileName, kind });
  };
  return <a href={url} onClick={handle} {...rest} />;
}
