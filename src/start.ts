import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { supabase } from "@/integrations/supabase/client";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Public server functions (such as the initial diagnostic) must remain callable
// without a logged-in Supabase user. If the browser has Supabase auth configured,
// attach its access token; if public env vars are unavailable, continue without
// a token. Server functions that require authentication must still enforce it
// on the server with requireSupabaseAuth.
const optionalSupabaseAuth = createMiddleware({ type: "function" }).client(
  async ({ next }) => {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      return next({
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch (error) {
      console.warn(
        "[Supabase auth] No se pudo recuperar una sesión del navegador; se continúa sin token para funciones públicas.",
        error,
      );
      return next();
    }
  },
);

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

// requestMiddleware runs on every request; functionMiddleware runs only on server functions.
export const startInstance = createStart(() => ({
  functionMiddleware: [optionalSupabaseAuth],
  requestMiddleware: [errorMiddleware, csrfMiddleware],
}));
