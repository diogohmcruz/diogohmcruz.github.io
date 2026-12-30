# Portfolio

My CV as the menu of a game console: <https://diogohmcruz.github.io>.

- **Start screen**: power on, power on without sound, or go to my LinkedIn page.
- **Start animation**: a small cube draws the letters D and C, and they become a glass cube. Press a key, or tap, to skip it.
- **Cube**: each side is one section. Up is Experience, right is Projects, left is Skills, and down is About me.
- **Section**: memory cards, a dot display, or a list of links.

|                   | Computer                                  | Phone                                      |
| ----------------- | ----------------------------------------- | ------------------------------------------ |
| Turn the cube     | Arrow keys, or drag with the mouse        | Drag                                       |
| Open a section    | Enter, or click                           | Tap                                        |
| Move in a section | Arrow keys, or the mouse                  | Tap, or swipe                              |
| Go back           | Escape, or the back button of the browser | Tap ESC, or the back button of the browser |

The text of the CV is normal HTML. It is there for search engines and screen readers, and also without JavaScript or WebGL.
The same data makes a PDF.

The site uses TypeScript, Vite and Three.js. Code makes the logo, the cube, the sounds and the pictures of the memory
cards. This is a tribute: the project has no connection with Nintendo and uses none of its files.

## Run it on your computer

You need Node 26.

```sh
npm install
npm run dev
```

Open the address that the terminal shows.

Other commands:

| Command           | What it does                                                   |
| ----------------- | -------------------------------------------------------------- |
| `npm run pdf`     | Makes `public/cv.pdf`                                          |
| `npm run icons`   | Makes the new or changed pictures in `public/icons/`           |
| `npm run build`   | Makes the PDF and the pictures, and builds the site in `dist/` |
| `npm run preview` | Shows the built site                                           |

## Where things are

| Place             | What it has                                                   |
| ----------------- | ------------------------------------------------------------- |
| `src/cv/`         | The data of the CV, and the code that makes HTML from it      |
| `src/main.ts`     | The states of the page, the controls, and the browser history |
| `src/boot/`       | The start screen, and the times of the start animation        |
| `src/scene/`      | The logo, the glass cube, and what is on its sides            |
| `src/audio/`      | The sounds                                                    |
| `src/led/`        | The dot display                                               |
| `src/cards.ts`    | The memory cards. `src/pictures.ts` gets their pictures       |
| `scripts/icons/`  | The renderer that makes the pictures of the memory cards      |
| `scripts/pdf.mjs` | The PDF                                                       |

## Edit the CV

All CV data is in `src/cv/data.ts`. The file `src/cv/schema.ts` shows the fields.
The site and the PDF both use this data.

- `experience` and `keyProjects` are the first two memory cards of the Experience screen. Each group in `records` is one more card.
- `repositories` is the Projects screen: public GitHub repositories, one on each page. The PDF has the first four only.
- Each group in `skills` is one memory card of the Skills screen. Use a maximum of six groups with 12 skills.
- The page finds where a skill was used: it looks for the name of the skill in each `stack` of `keyProjects` and `repositories`. Use the same name in both places.

Each job, project at work, record and skill has an `icon`. It is one of these:

- a slug from <https://simpleicons.org>, for example `apachekafka`
- a name from `SCENES` in `scripts/icons/scenes.ts`, for the small 3D scenes

`npm run icons` draws each icon as a small 3D film, and as a still picture for the banner in the details. The files are in
git, and the script draws only the new or changed ones. It stops with a message if an icon does not exist. The logos are
trademarks of their owners.

The banner also has a short name. For a project at work it is `name`. A record or a skill can have a `short` name.

`npm run dev` makes the PDF and the pictures only when it starts. If you change the data after that, run `npm run pdf`,
and also `npm run icons` for a new icon. The PDF supports Western European characters only, and the script shows a
warning if the data has other ones.

Some texts are not in the data. If your name or your role changes, change it in these places too:

- `index.html`: the title, the header, and the `description`, `author` and `og:` tags
- `src/boot/index.ts`: the name on the start screen and in the start animation
- `public/share.png`: the picture that LinkedIn and other apps show for a link to the site. No script makes it.

## Publish

The site, the PDF and this repository are public. Add only contact details that everybody can see.

1. Read `src/cv/data.ts` one more time.
2. Run `npm run build` and check the result with `npm run preview`.
3. Push the code to the `main` branch. This does not publish the site.
4. On GitHub, open **Actions > Deploy to GitHub Pages** and click **Run workflow**.
