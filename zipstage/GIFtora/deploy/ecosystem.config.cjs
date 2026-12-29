module.exports = {
  apps: [{
    name: 'giftora-api',
    cwd: __dirname + '/../server',
    script: 'src/index.js',
    instances: 1,
    autorestart: true,
    max_memory_restart: '400M',
    env: { NODE_ENV: 'production' },
  }],
};
