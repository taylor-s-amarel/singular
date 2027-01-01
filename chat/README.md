# The chat

- **[prompts.md](prompts.md)**: every prompt, word for word, in order.
- **log/**: the whole chat, turn by turn, with every answer and every step. It is not here yet, because only the owner of the account can export it.

## Put the whole chat in

1. In Claude on the web: **Settings > Privacy > Export data**. A download link comes by email. It works for 24 hours, maybe only once, so save the file right away.
2. Here in the repository: `node chat/import.mjs path/to/the-export.zip`

The script takes only this one chat out of the export. It removes email addresses, keys, phone numbers and Google links, and tells you what it took out. Long steps are shortened; `--all-steps` keeps them whole. Read through the result once before you push it.
