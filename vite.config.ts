import { defineConfig } from 'vite';
import { cv } from './src/cv/data.ts';
import { iconStyles } from './src/cv/icons.ts';
import { renderCv } from './src/cv/render.ts';

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'render-cv',
      // The CV text goes into the HTML at build time, so people and search engines read the same content.
      transformIndexHtml: (html) => ({
        html: html.replace('<!--cv-->', () => renderCv(cv)),
        tags: [{ tag: 'style', children: iconStyles(), injectTo: 'head' }],
      }),
    },
  ],
});
