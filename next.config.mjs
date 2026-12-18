/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    // These were copies of the American sports rounds, not picture rounds.
    return [
      { source: "/image-quizes/american-sports", destination: "/american-sports", permanent: true },
      { source: "/image-quizes/american-sports/:league", destination: "/american-sports/:league", permanent: true },
    ];
  },
};

export default nextConfig;
