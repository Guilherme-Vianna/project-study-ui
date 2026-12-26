"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

export function RouterLink(props: ComponentProps<typeof Link>) {
  return <Link {...props} />;
}
