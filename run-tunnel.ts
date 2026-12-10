import { startTunnel } from 'untun';

async function run() {
  console.log('[TUNNEL] Starting Cloudflare Tunnel for Tahbeer System on port 3000...');
  try {
    const tunnel = await startTunnel({
      port: 3000,
      acceptCloudflareNotice: true,
    });

    if (tunnel) {
      const url = await tunnel.getURL();
      console.log('\n==============================================================');
      console.log('  CLOUDFLARE TUNNEL ACTIVE');
      console.log(`  Public URL : ${url}`);
      console.log('  Share this URL to connect from any device over the internet.');
      console.log('==============================================================\n');
    }
  } catch (err: any) {
    console.error('\n[ERROR] Failed to start automatic Cloudflare tunnel (untun):', err?.message || err);
    console.log('\nTroubleshooting alternatives:');
    console.log(' 1. Run ./start-tunnel.sh (Linux) or start-tunnel.bat (Windows).');
    console.log(' 2. Or run: cloudflared tunnel --url http://localhost:3000');
    console.log(' 3. Or run via SSH: ssh -p 443 -R0:localhost:3000 a.pinggy.io\n');
  }
}

run();
