# Putting Wonderbang online

Everything runs in one free Vercel project. There is no separate server, so you don't need Render.

Wonderbang is separate from Jarvis: it gets its own GitHub repository and its own Vercel project. Only the AI keys are shared.

## 1. GitHub

Create a new, empty repository (no README), private if you like. Then, in this folder:

```
git branch -m main jarvis-history
git checkout --orphan main
git add -A
git commit -m "Wonderbang"
git remote add origin https://github.com/YOUR-NAME/YOUR-NEW-REPO.git
git push -u origin main
```

This starts a clean history. The old one contains real Jarvis chat messages, so do not push `jarvis-history` and do not use `git push --all`.

## 2. Vercel

1. Choose **Add New → Project** and pick the new repository. Do not link it to the Jarvis project.
2. Set **Root Directory** to `jarvis_web`.
3. Leave the AI keys out (see below), then press **Deploy**.

When it's live, scroll through the front page, press **Play**, then draw something and eat a few apples with it. Then open `/town` and type "What if it rained cows?". Both work without any key.

### Should you add an AI key?

Creatures, the laws, about 80 things people can name, common questions, the newspaper and the daily cases all work without one. A key adds two things: the town can build *anything* people name, and it can write a front page for *any* question.

**Don't add a Gemini or Groq key to a public site for students.** [Google's terms](https://ai.google.dev/gemini-api/terms) say you must be 18 or older to use the API, and that it can't be used in a website "directed towards or … likely to be accessed by" under-18s. [Groq's terms](https://console.groq.com/docs/legal/services-agreement) have a similar rule. This applies to free and paid keys. On the free plan, Google may also use what visitors type to improve its products, people may read it, and the site can't be offered in the EU, Switzerland or the UK.

Using a key on your own computer with `npm run dev`, to try things out, is a different matter, as long as you're 18 or over. Keep it in `.env`, which git ignores.

If you want the AI on the public site later, pick a provider whose terms allow under-18s and follow its safety rules, then change `api/what-if.js` to use it.

## 3. Optional extras

**Accounts**, so people can carry their record between devices:

1. Create a new Supabase project. No tables or SQL are needed.
2. In Vercel, add `VITE_SUPABASE_URL` (the project URL) and `VITE_SUPABASE_ANON_KEY` (the **publishable** key, never the secret one), then redeploy.
3. In Supabase, open **Authentication → URL Configuration**. Set **Site URL** to your site's address, and add the address with `/**` on the end to **Redirect URLs**.
4. Supabase's built-in email only reaches members of your own Supabase team, so visitors would never get their confirmation link. Add an email provider in **Authentication → Emails → SMTP Settings**, or turn off **Confirm email** in **Authentication → Sign In / Providers → Email**. Password resets need the email provider.

**Feedback form:** get a key from web3forms.com and add it in Vercel as `VITE_WEB3FORMS_ACCESS_KEY`. Without it, the About page links to your GitHub profile.

## Later

- **Updating the site:** commit and `git push`. Vercel follows `main`.
- **New web address:** add it in **Vercel → Settings → Domains**, then redeploy. If you use accounts, repeat step 3 of that section with the new address.
- **Google:** if Search Console gives you a new code, replace the `google-site-verification` line in `jarvis_web/index.html`. Then submit `/sitemap.xml`.
- **AI limits:** if you use the same AI key as Jarvis, heavy use of one can cause "too many requests" on the other.
