import type { NextConfig } from 'next';
import { resolve } from 'node:path';
import { config } from 'dotenv';

config({ path: resolve(process.cwd(), '../../.env') });
config({ path: resolve(process.cwd(), '../.env') });
config({ path: resolve(process.cwd(), '.env.local') });
config({ path: resolve(process.cwd(), '.env') });

const nextConfig: NextConfig = {
  transpilePackages: ['@bubies/shared'],
};

export default nextConfig;
