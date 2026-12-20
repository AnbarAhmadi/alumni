"use server";

// The TR | EN switch's action (Week 12): stores the chosen language in a cookie for a year and
// refreshes the page. It works with a plain form submit, so it also works without JavaScript.
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { secureCookies } from "@/lib/site";
import { LOCALE_COOKIE, isLocale } from "./locales";

export async function setLocaleAction(formData: FormData): Promise<void> {
  const locale = formData.get("locale");
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookies(),
  });
  revalidatePath("/", "layout");
}
