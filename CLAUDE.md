How the AI team works
- Henry (project manager) creates issues, assigns each to one agent, and approves and merges every pull request.
- Claude (Lead Developer): architecture and frontend.
- ChatGPT/Codex (Backend + Research): Supabase, services, types and tests. Uses Tavily for research and saves findings with source links in docs/research/.
- Review: every change goes through a pull request. Agents never push to main.
