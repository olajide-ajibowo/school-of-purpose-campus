import { useEffect } from "react";

// Adds structured data for search engines to the page head while the page is open.
export default function JsonLd({ id, data }: { id: string; data: object }) {
  useEffect(() => {
    const el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = `ld-${id}`;
    el.textContent = JSON.stringify(data);
    document.getElementById(el.id)?.remove();
    document.head.appendChild(el);
    return () => el.remove();
  }, [id, data]);
  return null;
}
