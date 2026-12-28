// This file stays tiny so it arrives quickly. The rest of the site comes after it,
// while the loading screen in index.html keeps people company.
window.loader.to(0.6)
import('./start.jsx').catch((error) => {
  console.error(error)
  window.loader.fail()
})
