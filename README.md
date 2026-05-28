# Task Manager App

A simple static task manager built with HTML, CSS, and JavaScript.

## Hosting on GitHub Pages

1. Create a new GitHub repository for this project.
2. In this local folder, run:

```powershell
cd "d:\Srish Projects\task-manager-app"
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

3. Open the repository on GitHub.
4. Go to `Settings` → `Pages`.
5. Under `Source`, choose `main` branch and `/ (root)` folder.
6. Save. Your site will be published at `https://<your-username>.github.io/<repo-name>/`.

Your GitHub Pages URL should be:

`https://Srishty757.github.io/task-manager-app/`

## Notes

- The app uses `localStorage` to persist tasks, filters, and form draft state.
- If you want a custom domain, add a `CNAME` file in the root and configure DNS.
