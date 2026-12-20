import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts"); // Week 12: the language (TR | EN)

const nextConfig: NextConfig = {
  output: "standalone",
  // Week 11: the reset link's URL holds the token, and Google's callback URL holds the code and
  // the state, so both are left out of the development request log.
  logging: {
    incomingRequests: { ignore: [/\/reset-password/, /\/login\/google/] },
  },
  experimental: {
    // Week 10: lets the access guard call forbidden(), which shows app/forbidden.tsx with status 403.
    authInterrupts: true,
  },
};

export default withNextIntl(nextConfig);
