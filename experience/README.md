# Homepage freight scene

The static site is served from `public/`. No build step or external JavaScript service is required at deployment. To edit the 3D artwork, run `npm ci` and `npm run build` from this folder with Node 22. Commit the changed sources and the resulting `public/assets/pcs-world.js` together.

Content and navigation live in the HTML pages. The home page links work without scripting. The story controller in `public/assets/story.js` imports the renderer only on wide, fine-pointer devices when motion is enabled. Two WebP images provide a backup without WebGL, or on smaller screens. Font and Three.js licenses are in `public/licenses/`.

Check desktop and mobile layouts, reduced motion, the chapter links, the motion toggle, the film, and the seven pricing links into the email inquiry page before publishing.
