# The chat

- **[conversation.md](conversation.md)**: the whole conversation, every prompt and every answer, with times, links and pictures in place.
- **[prompts.md](prompts.md)**: only the prompts, word for word, in order.

What is missing in both: the steps between two answers (commands, files, searches). Only the owner of the account can export those.

## Add the steps in between

1. In Claude on the web: **Settings > Privacy > Export data**. A download link comes by email. It works for 24 hours, maybe only once, so save the file right away.
2. Here in the repository: `node chat/import.mjs path/to/the-export.zip`. The pages go into `chat/log/`.

The script takes only this one chat out of the export. It removes email addresses, keys, phone numbers and Google links, and tells you what it took out. Long steps are shortened; `--all-steps` keeps them whole. Read through the result once before you push it.
