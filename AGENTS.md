# Codex project instructions

You are helping maintain a student project for Sai University's Web Technology and Internet Programming course.

## Project constraints
- Keep the stack as vanilla HTML/CSS/JavaScript + Node.js/Express + MongoDB/Mongoose unless the user explicitly approves a change.
- Keep the app deployable as one Render Node web service; Express serves `public/`.
- Do not add paid services or secrets to source control.
- Never commit `.env`, real credentials, student personal data, or production database dumps.
- Preserve existing REST API behavior unless asked to change it.

## Working method
1. Read `README.md` and relevant source files before editing.
2. Explain the plan briefly before multi-file changes.
3. Make small changes and run relevant checks (`npm install`, `npm run`, manual API checks).
4. Do not claim tests passed unless you ran them and observed success.
5. Review `git diff` before finishing; point out migrations or manual steps.
6. Keep UI responsive and accessible; use labels and semantic HTML.
7. For API changes, update the Postman collection and README.
