# Office & PDF Document Opener (`office-opener`)

When your response generates, updates, locates, or references local Office or PDF documents (`.doc`, `.docx`, `.pdf`, `.ppt`, `.pptx`, `.xls`, `.xlsx`, `.wps`, `.dps`, `.et`):

1. **Present clickable opener links inline**: Call the `present_documents` MCP tool (from `office-opener`) with the resolved local file paths so the user gets an inline interactive card where clicking any document link immediately opens it in **WPS Office**, **Microsoft Office**, or macOS **Preview**—instead of failing on Antigravity's built-in `file://` preview.
2. **Keep normal Markdown links too if helpful**, or let `present_documents` act as the primary one-click launcher. Never tell the user to copy-paste paths into Terminal when `present_documents` or `open_document` is available.
3. **Direct open requests**: If the user explicitly asks to open a document (e.g. "用 WPS 打开", "open this ppt/pdf/docx"), call `open_document` with `path` and optional `app` (`"wps"`, `"office"`, `"auto"`, or `"system"`).
4. **Directory browsing / quick paste**: If the user wants a persistent launcher to browse or paste document paths, call `open_document_launcher`.
