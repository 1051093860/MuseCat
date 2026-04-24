import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  webpack(config) {
    // Polyfill React.useEffectEvent for @mantine/hooks v9 compatibility with React 19 stable.
    // 'react$' (with $) is an EXACT alias — only matches `import 'react'`, not `import 'react/index.js'`,
    // which prevents a circular alias loop inside the polyfill itself.
    config.resolve.alias = {
      ...config.resolve.alias,
      // 'react$': path.resolve('./src/lib/react-use-effect-event-polyfill.cjs'),
    };
    return config;
  },
};

export default nextConfig;
