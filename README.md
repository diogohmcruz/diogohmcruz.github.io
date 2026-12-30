# Portfolio

My CV as the menu of a game console: <https://diogohmcruz.github.io>.

Turn the cube with the arrow keys, the mouse or a finger. Each side is one section: Experience, Projects, Skills and
About me. The text is normal HTML, so it is also there without JavaScript or WebGL. The same data makes a PDF.

The site uses TypeScript, Vite and Three.js. Code makes the logo, the cube, the sounds and the pictures. It is a tribute:
it has no connection with Nintendo and uses none of its files. The logos of the skills are trademarks of their owners.

## Run it on your computer

You need Node 26.

```sh
npm install
npm run dev
```

`npm run build` makes the site in `dist/`, and `npm run preview` shows it.

## Edit the CV

All data is in `src/cv/data.ts`, and `src/cv/schema.ts` explains each field.

`npm run dev` makes the PDF and the pictures only when it starts. After a change, run `npm run pdf`. After a new `icon`, run
`npm run icons`.

The name and the role are also in `index.html`, `src/boot/index.ts` and `public/share.png` (the picture for links to the site).

## Publish

The site, the PDF and this repository are public. Add only contact details that everybody can see.

1. Push to `main`. This does not publish the site.
2. On GitHub, open **Actions > Deploy to GitHub Pages** and click **Run workflow**.
