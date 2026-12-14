"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Page() {
  const router = useRouter();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    let path = params.get("page") || "/zh";
    if (!path.startsWith("/")) path = "/" + path;
    if (path === "/") path = "/zh";
    if (path === "/admin") path = "/zh/admin";
    const [, code, section] = path.split("/");
    if (location.hash === "#catalog" && section !== "admin")
      path = "/" + (code || "zh") + "/admin";
    router.replace(path);
  }, [router]);
  return null;
}
