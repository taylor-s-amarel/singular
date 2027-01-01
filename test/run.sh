#!/bin/bash
cd /home/claude/test; node shot.mjs "$@" 2>&1 | grep -v -E 'agent-proxy|accounts.google|^If a host|^Allowed|^Use the Read'
