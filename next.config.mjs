/** @type {import('next').NextConfig} */
const nextBuildWorkers = Number.parseInt(process.env.NEXT_BUILD_WORKERS ?? "", 10);

const nextConfig = {
  output: "standalone",
  experimental:
    Number.isInteger(nextBuildWorkers) && nextBuildWorkers > 0
      ? {
          cpus: nextBuildWorkers,
        }
      : undefined,
};

export default nextConfig;
