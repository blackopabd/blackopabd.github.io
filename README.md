# blackopabd

A portfolio you walk through. Scroll down and a stick figure walks sideways through a 3D world, stopping at each project. Built with React, Three.js and Vite.

## Run it

```
npm install
npm run dev
```

## Change what it says

Everything is in `src/content.js`: the projects, the skills, the links and every line he speaks. While `npm run dev` is running, dashed boxes point out missing links and pictures. Visitors never see those.

To add a project, copy the example above `moreProjects` in that file. It gets its own shop on the high street, and the walk gets longer to fit.

For pictures, save the file in `public/work` and add it to the project's `images`. The first picture also goes on the big screen in the 3D world.

The rooftop gallery comes from the `moreWebsites` list in the same file. Add an entry and it gets its own screen.

## Publish it on GitHub Pages

1. Make a public repo called `your-username.github.io` and push this folder to its `main` branch.
2. In the repo, open Settings, then Pages, and set Source to **GitHub Actions**.
3. In the Actions tab, run "Publish to GitHub Pages" once. After that, every push publishes by itself.

## Where things are

- `src/content.js`: the words and links
- `src/world/track.js`: the route, meaning where he walks, jumps, rides and stops
- `src/world/scenery.js`: the buildings, truck, signs and everything else you see
- `src/world/zones.js`: the colours for each time of day
- `src/world/figure.js`: the stick figure and his poses
- `src/components`: the speech bubble, project panel, progress bar and simple version
