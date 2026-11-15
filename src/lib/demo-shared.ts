/** Demo constants that are safe to import from client components. See src/lib/demo.ts. */
export const DEMO_DOMAIN = "demo.serviceherolink.app";
export const DEMO_ORG_SLUG = "serviceherolink-demo-pantry";
export const DEMO_STATUS = "DEMO";

export const isDemoEmail = (email?: string | null) => !!email && email.toLowerCase().endsWith(`@${DEMO_DOMAIN}`);
