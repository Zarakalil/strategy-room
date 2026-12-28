# The Strategy Room: setup

## Put it online (once)
1. Install GitHub Desktop. Create a **private** repository called `strategy-room`, copy everything in this folder into it, then commit and push. Include the hidden `.gitignore` file.
2. On GitHub, open `admin/config.yml` and change `YOUR-GITHUB-NAME` to your GitHub username. Save (commit).
3. In Netlify, open your current site: Project configuration > Build & deploy > Continuous deployment > Link repository. Choose `strategy-room`. This keeps your web address.
4. When the deploy finishes, check the site and send a test enquiry.

## Sign in to the editor
1. On GitHub: Settings > Developer settings > Fine-grained personal access tokens > Generate. Give it access to `strategy-room` only, with **Contents: Read and write**.
2. Go to `your-site-address/admin/`, choose the token sign-in and paste it. Keep the token private; make a new one when it expires.

## Editing
- **Articles:** Articles > new. Give it a title, category, date and text, then save. A title with no text shows as a card only.
- **Copy and images:** Page copy and images > choose the page.
- **Colours and home page order:** Design.
- **Layout:** `src/template.html` on GitHub.

Each save goes live after Netlify rebuilds. If a build fails, the last working site stays up.
A price that appears in several places has to be changed in each one.
