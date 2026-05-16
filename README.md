# Neon Chain Reaction

Simple vanilla JS/HTML/CSS implementation of a Chain Reaction-style game.

## Run

Serve the project directory and open the UI in a browser (recommended):

- Using Python (built-in):
  ```bash
  cd D:\Users\HP\WebstormProjects\untitled
  python -m http.server 8000
  # open http://localhost:8000/ui.html
  ```

- Using npx http-server:
  ```bash
  npx http-server . -p 8000 --silent
  # open http://localhost:8000/ui.html
  ```

## Files
- `ui.html` — game UI
- `src/main.js` — game logic
- `style.css` and `public/style.css` — styles

## Git & GitHub
Initialize a local repo and push to GitHub (replace placeholders):

```bash
cd D:\Users\HP\WebstormProjects\untitled
git init
git add .
# include Copilot co-author trailer in the commit
git commit -m "Initial commit" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
# create remote on GitHub and push
# Option A (gh CLI):
# gh repo create <OWNER>/<REPO> --public --source=. --remote=origin --push
# Option B (manual):
# create an empty repo on github.com, then:
# git branch -M main
# git remote add origin git@github.com:<OWNER>/<REPO>.git
# git push -u origin main
```

## License
MIT — see LICENSE file
