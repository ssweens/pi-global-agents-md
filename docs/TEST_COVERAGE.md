# Test coverage

`npm test` covers the extension handler's observable contract:

- Full-file injection at the start of the context file list, with fresh reads on later runs.
- Skips for disabled context-file loading and Pi subsessions.
- Duplicate detection by canonical path and identical content.
- No-op behavior for absent and whitespace-only files.

The test uses a fake Pi event registrar and temporary files; it does not call a model provider.
