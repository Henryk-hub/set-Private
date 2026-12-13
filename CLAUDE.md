Project: LanHub

What this project is

LanHub is a futuristic, interactive discovery and personal development platform designed for teenagers aged 13–19. It helps young people explore their interests, discover their talents, develop practical skills, experiment with new activities, explore career possibilities and find opportunities to shape their own future.

The platform focuses on five main discovery categories: Technology, Finance, Skills, Hobbies and Talents, supported by interactive assessments, personalized recommendations, practical projects, learning resources and opportunity discovery.

LanHub is built around the philosophy:

"Your future isn't one path. Discover your own."

The initial target audience is Kenyan teenagers, with the long-term goal of expanding across Africa and internationally.

Tech stack

- Frontend: React with TypeScript.
- Build tool: Vite.
- Styling: Tailwind CSS.
- Animations: Framer Motion.
- Icons: Lucide React.
- Routing: React Router.
- Backend and Database: Supabase.
- Authentication: Supabase Auth.
- Validation: Zod.
- Version Control: Git and GitHub.
- - Development Environment: Claude and ChatGPT/Codex, coordinated through GitHub. Tavily is used for research.

Architecture principles

- Use reusable React components.
- Maintain a modular and scalable folder structure.
- Use TypeScript for type safety.
- Separate UI components, pages, hooks, services, utilities and data.
- Keep business logic separate from presentation.
- Use Supabase for persistent user data and backend functionality when configured.
- Use realistic sample data when backend services are unavailable.
- Never expose secret keys or sensitive credentials in frontend code.

How the AI team works

- Research: The "research" label on an issue triggers an automatic summary with relevant sources. Read and understand the research summary before starting implementation. Verify important technical claims and use reliable documentation where appropriate.

- Building: Claude implements features and fixes when mentioned with "@claude" on an issue or pull request. Claude should first inspect the existing codebase, understand the project architecture and identify the files affected before making changes.

- Review: Every change must go through a pull request. Agents must never push directly to "main". All changes should be reviewed, tested and approved before merging.

Rules for all agents

1. Make small, focused changes. One issue per pull request.
2. Always create a new branch for each task. Never work directly on "main".
3. Follow the existing project architecture and conventions.
4. Inspect existing components and functionality before creating replacements.
5. Avoid unnecessary dependencies and duplicated code.
6. Explain what changed, why it changed and how it was tested in every pull request description.
7. Do not edit files under ".github/workflows/" or touch secrets unless the issue explicitly requests it.
8. Never commit API keys, passwords, access tokens or other sensitive credentials.
9. Do not hardcode credentials or expose private environment variables.
10. If a task is unclear, ask for clarification in an issue comment instead of making assumptions.
11. Do not remove existing functionality unless explicitly requested or required by the task.
12. Keep changes compatible with the existing technology stack.
13. Test all affected features before submitting a pull request.
14. Update relevant documentation when introducing new functionality or changing setup procedures.
15. Do not claim that a feature works unless it has actually been implemented and tested.

Code style

General conventions

- Use TypeScript rather than plain JavaScript for application code.
- Use functional React components and React hooks.
- Use descriptive, meaningful names for variables, functions and components.
- Use PascalCase for React components and interfaces.
- Use camelCase for variables, functions and hooks.
- Use UPPER_SNAKE_CASE for global constants.
- Avoid unnecessarily large components. Break complex components into smaller reusable components.
- Keep functions focused on a single responsibility.
- Avoid unnecessary abstractions and overengineering.

File naming

- React components: PascalCase (e.g. "DiscoveryCard.tsx").
- Hooks: camelCase with the "use" prefix (e.g. "useUserProgress.ts").
- Utilities: camelCase (e.g. "formatDate.ts").
- Types: descriptive TypeScript names (e.g. "UserProfile.ts").
- Pages: descriptive names consistent with the existing routing conventions.

UI and design conventions

- Follow LanHub's established design system.
- Maintain consistent spacing, typography, colors and component styles.
- Use the existing Tailwind configuration and reusable design tokens.
- Follow the futuristic visual identity using midnight backgrounds, electric blue, purple and cyan accents.
- Keep animations subtle, purposeful and performant.
- Ensure responsive layouts across mobile, tablet and desktop.
- Prioritize accessibility, readable typography and keyboard navigation.
- Avoid cluttered layouts, excessive gradients and unnecessary visual effects.
- Use reusable UI elements rather than duplicating styles across pages.

Testing and quality assurance

- Add tests for new functions and important business logic.
- Test components that introduce meaningful user interactions.
- Run TypeScript checks and resolve type errors.
- Run the project's linting and formatting checks.
- Test affected pages and navigation routes.
- Verify responsive behavior on mobile and desktop.
- Check form validation, error states and loading states.
- Test database interactions when backend services are configured.
- Never submit knowingly broken or incomplete functionality.

Security and privacy

- Protect user information, especially because LanHub serves teenagers.
- Collect only the information necessary for platform functionality.
- Never expose private user information by default.
- Validate and sanitize user inputs.
- Apply appropriate Supabase Row Level Security policies.
- Keep administrative privileges and service-role credentials on trusted server-side environments.
- Do not introduce unrestricted direct messaging or unsafe public user interactions.
- Follow applicable child protection and data protection requirements.

LanHub development philosophy

Every feature should support at least one of the following goals:

1. Help teenagers discover something about themselves.
2. Help them explore new interests and possibilities.
3. Help them develop practical and useful skills.
4. Help them experiment through real-world activities and projects.
5. Help them discover educational and personal development opportunities.

Do not build features simply because they look impressive.

Prioritize functionality, accessibility, safety, maintainability and a genuinely useful experience.

The ultimate goal is to make LanHub a platform where teenagers can explore who they are, discover what they enjoy and develop the confidence to create their own paths.
Roles and ownership
Claude: src/components, src/pages, tailwind config, routing, package.json, docs/ (not docs/research/).
ChatGPT/Codex: supabase/, src/services, src/types, tests, docs/research/.
Never edit files owned by the other agent. Ask Henry first.
