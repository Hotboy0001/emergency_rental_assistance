# Architecture

The Next App Router uses one route dispatcher for the public catalog and a shared portal shell configured by role. Static route parameters enumerate the public and workspace pages. Interactive widgets use local React state. Portal routes intentionally allow direct access to synthetic records.

The draft workspace uses Next.js Server Actions and a separate server-side SQLite repository. A random HttpOnly session cookie resolves to a server-generated owner and fictional tenant. Every draft read and write resolves that scope from the active session. Draft inserts use a compound key, and updates require the last saved revision to prevent stale writes. The seeded agency policy is enforced on the server. A typed US English and US Spanish message catalog localizes the workspace without changing the portal shell.

Challenge and identity contracts show the shape of future providers. Add official OAuth and approved hosted identity proofing behind server service boundaries. Adopt shadcn/ui primitives when richer form and dialog interactions justify them.
SQLite is the single-instance sandbox adapter. Move the repository to PostgreSQL and Prisma for shared staging, preserving tenant and owner keys and revision checks. The independent portal fixtures remain public demonstration data.