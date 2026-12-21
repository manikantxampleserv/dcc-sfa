const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const sourcePath = path.join(projectRoot, 'web.config');
const defaultTargets = [
  'dist',
  'dist-staging',
  'dist-production',
  'dist-testing',
  'dist-demo',
];

const copyWebConfig = targetDir => {
  if (!fs.existsSync(sourcePath) || !fs.existsSync(targetDir)) {
    return;
  }
  fs.copyFileSync(sourcePath, path.join(targetDir, 'web.config'));
};

const copyPrismaClient = targetDir => {
  if (!fs.existsSync(targetDir)) {
    return;
  }

  const clientPkgPath = require.resolve('@prisma/client/package.json', {
    paths: [projectRoot],
  });
  const prismaClientSrc = path.dirname(clientPkgPath);
  const nodeModulesDir = path.resolve(prismaClientSrc, '..', '..');
  const dotPrismaSrc = path.join(nodeModulesDir, '.prisma', 'client');

  const targetNodeModules = path.join(targetDir, 'node_modules');
  const prismaClientDest = path.join(targetNodeModules, '@prisma', 'client');
  const dotPrismaDest = path.join(targetNodeModules, '.prisma', 'client');

  fs.rmSync(prismaClientDest, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(prismaClientDest), { recursive: true });
  fs.cpSync(prismaClientSrc, prismaClientDest, { recursive: true });

  if (fs.existsSync(dotPrismaSrc)) {
    fs.rmSync(dotPrismaDest, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(dotPrismaDest), { recursive: true });
    fs.cpSync(dotPrismaSrc, dotPrismaDest, { recursive: true });
  }
};

const targetArg = process.argv[2];
if (targetArg) {
  const targetDir = path.join(projectRoot, targetArg);
  copyWebConfig(targetDir);
  copyPrismaClient(targetDir);
} else {
  for (const target of defaultTargets) {
    copyWebConfig(path.join(projectRoot, target));
  }
}
