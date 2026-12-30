# Portfolio

My personal CV site. It uses Vite and TypeScript. It also makes a PDF of the CV.

## Run it on your computer

You need Node 26.

```sh
npm install
npm run dev
```

Open the address that the terminal shows.

Other commands:

| Command           | What it does                              |
| ----------------- | ----------------------------------------- |
| `npm run pdf`     | Makes `public/cv.pdf`                     |
| `npm run build`   | Makes the PDF and builds the site in `dist/` |
| `npm run preview` | Shows the built site                      |

## Edit the CV

All CV data is in `src/cv/data.ts`. The file `src/cv/schema.ts` shows the fields.
The site and the PDF both use this data.

Each job and each skill has an `icon`. It is one of these:

- a slug from <https://simpleicons.org>, for example `apachekafka`
- a name from `PICTURES` in `src/cv/icons.ts`, for the small dot pictures

The build stops with a message if an icon does not exist. The logos are trademarks of their owners.

Your name is also written in `index.html` (page title, description and header). Change it there too.

After you change the data, run `npm run pdf`. The `dev` server does not remake the PDF by itself.

The PDF only supports Western European characters. The script shows a warning if the data has other characters.

## Publish

**Do not publish while the CV data is invented.** Replace all of it with your real data first.
Remember that the site and the PDF are public: add only contact details that everybody can see.

1. Replace the data in `src/cv/data.ts`.
2. Run `npm run build` and check the result with `npm run preview`.
3. On GitHub, create a repository with the name `diogohmcruz.github.io`.
   With a free account, the repository must be public. All files and the Git history are then public too.
4. In the repository, open **Settings > Pages**. Set **Source** to **GitHub Actions**.
5. Push the code to the `main` branch.
6. Open **Actions > Deploy to GitHub Pages** and click **Run workflow**.

The site is then at <https://diogohmcruz.github.io>.

A push does not publish the site. To publish a change, run the workflow again.
