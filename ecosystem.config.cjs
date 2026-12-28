module.exports = {
  apps: [{
    name: 'cedros-ping-pong',
    cwd: __dirname,
    script: './src/index.js',
    node_args: '--env-file=.env',
    instances: 1,
    exec_mode: 'fork',
    watch: false,
  }],
};
