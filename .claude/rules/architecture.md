---

paths:

- "app/routes.ts"
- "app/routes/**"
- "app/.server/db/schema.ts"
- "app/.server/db/schema/**"
- "app/.server/auth.ts"
- "app/.server/adapters/container.ts"
- "app/.server/adapters/identity/**"
- "app/shared/auth-destination.ts"
- "app/features/admin/guard.server.ts"

---

- `ARCHITECTURE.md` maps the routes, the database ERD and the sign-in flow. Update it in the same PR as any change to a route, an API or webhook endpoint, a table or column, a guard, or the session flow.
- Routes: edit the route table diagram and the "Who may open what" table. Schema: add or change the table in the `erDiagram` and the notes under it. Auth: edit the sequence diagrams.
- Mermaid blocks must stay valid: paste a changed one into https://mermaid.live if unsure.
