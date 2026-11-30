export const publicRoutes = [
  "/login",
  "/sign-up",
  "/reset-password",
] as const;

export const protectedRoutes = ["/main"] as const;

export const routes = [...publicRoutes, ...protectedRoutes] as const;

export type Route = (typeof routes)[number];