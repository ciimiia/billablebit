"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

function getCookie(name: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`))
    ?.split("=")[1];
}

/** Writes the browser's UTC offset into a "tz" cookie so server components can render times in the viewer's local timezone. */
export default function TzSync() {
  const router = useRouter();

  useEffect(() => {
    const offset = String(new Date().getTimezoneOffset());
    if (getCookie("tz") !== offset) {
      document.cookie = `tz=${offset}; path=/; max-age=31536000; SameSite=Lax`;
      router.refresh();
    }
  }, [router]);

  return null;
}
