#!/bin/sh
set -eu

# 无第三方依赖：直接产出可运行的运行时目录
rm -rf dist
mkdir -p dist
cp server.js package.json run.sh dist/
cp -R public dist/public
chmod 755 dist/run.sh

# 启动前置校验：入口与首页必须存在
test -s dist/server.js
test -s dist/public/index.html
test -x dist/run.sh
