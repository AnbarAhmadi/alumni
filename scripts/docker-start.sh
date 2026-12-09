#!/bin/sh
# The production container's start command (Dockerfile CMD, ddd.md Deployment):
# first the start-up tasks (migrations, the optional demo seed, ADMIN_EMAIL), then the app.
# `exec` makes the Next.js server PID 1, so it gets Docker's stop signal directly.
set -e
node /app/tools/scripts/start-tasks.mts
exec node /app/server.js
