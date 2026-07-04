module.exports = {
  apps: [
    {
      name: 'scribe',
      script: 'node_modules/next/dist/bin/next',
      args: 'start',
      instances: 4,
      exec_mode: 'cluster',
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 3105,
      },
      kill_timeout: 5000,
      wait_ready: true,
      listen_timeout: 10000,
    },
  ],
};
