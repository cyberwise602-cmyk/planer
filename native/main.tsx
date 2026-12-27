/// <reference types="vite/client" />
import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { AppProvider } from "@/context/AppContext";
import { AppShell } from "@/components/layout/AppShell";
import PlannerLayout from "@/app/(app)/planner/layout";
import { usePathname } from "./navigation";
import "@/app/globals.css";

const pages = import.meta.glob<ComponentType>(["../src/app/**/page.tsx", "!../src/app/page.tsx"], {
  eager: true,
  import: "default",
});
const routes = new Map(Object.entries(pages).map(([file, Page]) => {
  const path = file.replace("../src/app", "").replace("/page.tsx", "");
  return [path.replace("/(app)", ""), { Page, inShell: path.startsWith("/(app)") }];
}));

function App() {
  const path = usePathname();
  const route = path.replace(/^\/(goals|projects)\/[^/]+$/, "/$1/[id]");
  const { Page, inShell } = routes.get(route) ?? routes.get("/dashboard")!;
  const page = <Page key={path} />;
  if (!inShell) return page;
  return <AppShell>{path.startsWith("/planner/") ? <PlannerLayout>{page}</PlannerLayout> : page}</AppShell>;
}

if (window.My2027Android) window.print = () => window.My2027Android?.printPage();

createRoot(document.getElementById("root")!).render(<AppProvider><App /></AppProvider>);
