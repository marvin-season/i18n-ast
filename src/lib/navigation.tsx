"use client";

import { useMemo, type ComponentProps } from "react";
import NextLink from "next/link";
import {
  usePathname as useNextPathname,
  useRouter as useNextRouter,
} from "next/navigation";

export function usePathname() {
  return useNextPathname() || "/zh";
}

export function useRouter() {
  const router = useNextRouter();
  return useMemo(
    () => ({
      refresh: () => location.reload(),
      push: (href: string) => router.push(href),
      replace: (href: string) => router.replace(href),
    }),
    [router],
  );
}

export default function Link({
  href,
  ...props
}: ComponentProps<typeof NextLink>) {
  return <NextLink href={href || "/"} {...props} />;
}
