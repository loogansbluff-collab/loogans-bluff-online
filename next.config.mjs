/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_AIRPORT_TEST_BUILD: process.env.VERCEL_ENV === "preview" &&
      process.env.VERCEL_GIT_COMMIT_REF === "test/gyro-refuel-pads" ? "1" : "0",
  },
};

export default nextConfig;
