import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { installActionErrorToasts } from "./lib/action-error-toasts.ts";

installActionErrorToasts();
createRoot(document.getElementById("root")!).render(<App />);
