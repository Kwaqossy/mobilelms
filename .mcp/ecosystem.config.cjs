module.exports = {
  apps: [
    {
      name: 'lms-mcp-mysql-server',
      script: '/var/www/html/splitdev/.mcp/index.js',
      cwd: '/var/www/html/lms',
      interpreter: 'node',
      env: {
        DB_HOST: 'localhost',
        DB_USER: 'root',
        DB_PASSWORD: 'slawek123',
        DB_NAME: 'lms',
        NODE_ENV: 'production'
      },
      error_file: '/var/log/lms-mcp-mysql-error.log',
      out_file: '/var/log/lms-mcp-mysql-out.log',
      merge_logs: true
    },
    {
      name: 'lms-mcp-filesystem-server',
      script: '/var/www/html/splitdev/.mcp/mcp-servers-repo/src/filesystem/dist/index.js',
      cwd: '/var/www/html/lms',
      interpreter: 'node',
      args: ['/var/www/html/lms'],
      error_file: '/var/log/lms-mcp-filesystem-error.log',
      out_file: '/var/log/lms-mcp-filesystem-out.log',
      merge_logs: true
    },
    {
      name: 'lms-mcp-git-server',
      script: '/var/www/html/splitdev/.mcp/git_venv/bin/python',
      args: ['-m', 'mcp_server_git', '--repository', '/var/www/html/lms'],
      cwd: '/var/www/html/lms',
      interpreter: 'none',
      error_file: '/var/log/lms-mcp-git-error.log',
      out_file: '/var/log/lms-mcp-git-out.log',
      merge_logs: true
    },
    {
      name: 'lms-mcp-memory-server',
      script: '/var/www/html/splitdev/.mcp/mcp-servers-repo/src/memory/dist/index.js',
      cwd: '/var/www/html/lms',
      interpreter: 'node',
      env: {
        MEMORY_FILE_PATH: '/var/www/html/lms/.mcp/memory.jsonl'
      },
      error_file: '/var/log/lms-mcp-memory-error.log',
      out_file: '/var/log/lms-mcp-memory-out.log',
      merge_logs: true
    },
    {
      name: 'lms-mcp-sequential-server',
      script: '/var/www/html/splitdev/.mcp/mcp-servers-repo/src/sequentialthinking/dist/index.js',
      cwd: '/var/www/html/lms',
      interpreter: 'node',
      error_file: '/var/log/lms-mcp-sequential-error.log',
      out_file: '/var/log/lms-mcp-sequential-out.log',
      merge_logs: true
    },
    {
      name: 'lms-mcp-puppeteer-server',
      script: '/var/www/html/splitdev/.mcp/puppeteer/node_modules/@modelcontextprotocol/server-puppeteer/dist/index.js',
      cwd: '/var/www/html/lms',
      interpreter: 'node',
      error_file: '/var/log/lms-mcp-puppeteer-error.log',
      out_file: '/var/log/lms-mcp-puppeteer-out.log',
      merge_logs: true
    }
  ]
};
