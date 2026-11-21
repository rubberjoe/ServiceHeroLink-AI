import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/app-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getAppUrl();
  const paths = [
    "",
    "/opportunities",
    "/organizations",
    "/how-our-ai-works",
    "/impact",
    "/stories",
    "/privacy",
    "/login",
    "/register",
  ];
  return paths.map((path) => ({
    url: `${base}${path || "/"}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: path === "" ? 1 : 0.7,
  }));
}
