"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { mainNav } from "@/content/site";

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/courses/") return pathname.startsWith("/courses") || pathname.startsWith("/product");
  return pathname.startsWith(href.replace(/\/$/, ""));
}

export function NavLinks() {
  const pathname = usePathname() ?? "/";
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-0 text-[14px] max-md:justify-between md:gap-x-7">
      {mainNav.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-11 items-center ${active ? "text-ink" : "text-ink-2"} hover:text-ink`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
