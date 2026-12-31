# card-web

A personal site with one page: an interactive 3D badge, with a flat card and plain HTML as fallbacks.

## Workflow

- The toolchain is Vite+ (`vp`), not plain Vite. Scripts are in `package.json`.
- Before committing, run `npx vp fmt`, `npx vp lint` and `npm test -- --run`.
- Check visual and physics changes in the browser, at phone size too.
- Branch from `develop` and open pull requests into it. `develop` goes to `main` in its own pull request.

## Code

- Keep personal details in the profile file, not spread through the code.
- Keep the fallbacks in step with the 3D card.
- Respect `prefers-reduced-motion` in anything that moves.
- Keep everything usable by keyboard and screen reader.
- Prefer clear names to comments. Comment only what the code can't show.

## Commits

Use `type: subject`, imperative and lowercase, with no full stop: `feat: add a dark theme`.

Types: `feat`, `fix`, `perf`, `refactor`, `style`, `test`, `docs`, `chore`. Formatting gets its own `style` commit.
