import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { initializeI18n } from "./i18n/runtime.ts";
import "./styles.css";

const root = createRoot(document.getElementById("root")!);

try {
  await initializeI18n();
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  root.render(
    <p className="mx-auto max-w-3xl p-6" role="alert">
      词库初始化失败。{message}
    </p>,
  );
}

if (import.meta.hot) {
  import.meta.hot.on("i18n:catalog-updated", () => location.reload());
}
