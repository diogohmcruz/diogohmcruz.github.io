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
| `npm run icons`   | Makes the new or changed pictures in `public/icons/` |
| `npm run build`   | Makes the PDF and the pictures, and builds the site in `dist/` |
| `npm run preview` | Shows the built site                      |

## Edit the CV

All CV data is in `src/cv/data.ts`. The file `src/cv/schema.ts` shows the fields.
The site and the PDF both use this data.

- `experience` and `keyProjects` are the first two memory cards of the Experience screen. Each group in `records` is one more card.
- `repositories` is the Projects screen: public GitHub repositories, one on each page. The PDF has the first four only.
- Each group in `skills` is one memory card of the Skills screen. Use a maximum of six groups with 12 skills.
- The page finds where a skill was used: it looks for the name of the skill in each `stack` of `keyProjects` and `repositories`. Use the same name in both places.

Each job, record and skill has an `icon`. It is one of these:

- a slug from <https://simpleicons.org>, for example `apachekafka`
- a name from `SCENES` in `scripts/icons/scenes.ts`, for the small 3D scenes

`npm run icons` draws each icon as a small 3D film, and as a still picture for the banner in the details. It has its own renderer, with no other tools. The files are in git, and the script draws only the new or changed ones. A record or skill can have a `short` name for its banner.

The script stops with a message if an icon does not exist. The logos are trademarks of their owners.

Your name and role are also written in `index.html` (page title, description and header). Change it there too.

After you change the data, run `npm run pdf`. The `dev` server does not remake the PDF by itself.

The PDF only supports Western European characters. The script shows a warning if the data has other characters.

## Publish

The site and the PDF are public. Add only contact details that everybody can see.

1. Read `src/cv/data.ts` one more time.
2. Run `npm run build` and check the result with `npm run preview`.
3. On GitHub, create a repository with the name `diogohmcruz.github.io`.
   With a free account, the repository must be public. All files and the Git history are then public too.
4. In the repository, open **Settings > Pages**. Set **Source** to **GitHub Actions**.
5. Push the code to the `main` branch.
6. Open **Actions > Deploy to GitHub Pages** and click **Run workflow**.

The site is then at <https://diogohmcruz.github.io>.

`public/share.png` is the picture that LinkedIn and other apps show for a link to the site. It has the name and the job
title, so make it again if one of them changes. Its text is in the `og:` tags of `index.html`.

A push does not publish the site. To publish a change, run the workflow again.
