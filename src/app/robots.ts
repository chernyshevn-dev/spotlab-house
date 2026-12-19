export const dynamic = "force-static";
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      ...(process.env.NEXT_PUBLIC_INDEXABLE === "1"
        ? { allow: "/" }
        : { disallow: "/" }),
    },
  };
}
