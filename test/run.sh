#!/bin/bash
cd "$(dirname "$0")"; node shot.mjs "$@" 2>&1 | grep -v -E 'agent-proxy|accounts.google|^If a host|^Allowed|^Use the Read'
