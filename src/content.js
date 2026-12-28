// Everything the site says lives in this file.
// Change the words, links and projects here. The 3D world builds itself from it.

export const name = 'blackopabd'

// How people reach you. Leave a link as '' and its button stays hidden.
export const contact = {
  email: 'abdullah2025b@gmail.com',
  github: '', // e.g. 'https://github.com/your-username'
  fiverr: '', // e.g. 'https://www.fiverr.com/your-username'
}

// These hang from the washing line on the rooftop. Up to 8 fit.
export const skills = [
  'React',
  'Three.js',
  'JavaScript',
  'Node.js',
  'Express',
  'Tailwind',
  'MongoDB',
]

// The three main stops. Each has its own district, so keep their ids as they are.
export const projects = [
  {
    id: 'codegame',
    title: 'CodeGame',
    sign: ['CodeGame'],
    summary: 'A web platform that teaches C++ as a game.',
    about: [
      'My final year project. You learn C++ chapter by chapter with six characters as your guides, earning XP and moving up tiers. AI judges how confident you are in each skill.',
      'It opens on a 3D world you travel through, and there is a leaderboard and a forum behind it.',
    ],
    builtWith: ['React', 'Three.js', 'GSAP', 'Tailwind CSS', 'Node.js', 'Express', 'MongoDB'],
    // Pictures live in public/work. The first one also goes on the big screen in the 3D world.
    images: ['work/codegame.webp', 'work/codegame-world.webp'],
    say: 'This was my final year project. It teaches C++ by turning it into a game.',
  },
  {
    id: 'redbrick',
    title: 'Redbrick Logistics',
    sign: ['Redbrick', 'Logistics'],
    summary: 'A website for a UK company that hires out vehicles with drivers.',
    about: [
      'A multi-page site covering the services, the areas they work in and how to get a quote. The quote and contact forms check what you typed before they send it.',
      'The look comes from the name: warm brick reds from start to finish.',
    ],
    builtWith: ['React', 'React Router', 'Tailwind CSS', 'Framer Motion', 'React Hook Form', 'Zod', 'Express'],
    images: ['work/redbrick.webp', 'work/redbrick-fine-art.webp', 'work/redbrick-quote.webp'],
    say: 'I built this one for a logistics company. Mind the forklifts.',
  },
  {
    id: 'firstshift',
    title: 'First Shift Recruitment',
    sign: ['First Shift', 'Recruitment'],
    summary: 'A website for a recruitment company that supplies staff across the UK.',
    about: [
      'It covers driving, warehouse, security, office and facilities work. Employers can request staff, from one worker for a shift to a whole permanent team, and candidates can look for work.',
    ],
    builtWith: ['React', 'React Router', 'Vite'],
    images: ['work/first-shift.webp', 'work/first-shift-services.webp'],
    say: 'This one finds staff for companies all over the UK. Everyone upstairs is hiring.',
  },
]

// Add more projects here. Each one gets its own shop on the high street,
// between the freight yard and the offices, and the walk gets longer to fit.
// Copy this, take out the slashes and fill it in:
//
// {
//   id: 'autoshop',
//   title: 'Autoshop',
//   sign: ['Autoshop'],            // one or two short lines
//   color: '#2f7f6d',              // the shop's colour
//   summary: 'One sentence about it.',
//   about: ['A paragraph or two.'],
//   builtWith: ['React'],
//   images: ['work/autoshop.png'],
//   say: 'What the stick figure says when he gets there.',
// },
export const moreProjects = []

// The rooftop gallery, just before "Say hello". Each website gets its own screen.
// board and letters are the colours of its sign. Pictures live in public/work,
// and the first one goes on the screen.
export const moreWebsites = [
  {
    id: 'neytod',
    title: 'Neytod Construct',
    summary: 'A construction company in Ireland. Visitors can see its services and past projects, then ask for a quote.',
    images: ['work/neytod.webp'],
    say: 'A construction company over in Ireland.',
    board: '#2a2320',
    letters: '#ffffff',
  },
  {
    id: 'rn-bathrooms',
    title: 'RN Bathrooms',
    summary: 'A bathroom renovation company, with its designs and services set out for homeowners.',
    images: ['work/rn-bathrooms.webp'],
    say: 'This one is for a bathroom renovation company.',
    board: '#17130f',
    letters: '#d1ad4a',
  },
  {
    id: 'truckhire',
    title: 'TruckHire UK',
    summary: 'HGV driver hire across the UK. Businesses come to hire a driver, and drivers come to find work.',
    images: ['work/truck-hire.webp'],
    say: 'HGV drivers for hire, all across the UK.',
    board: '#101a33',
    letters: '#ffb800',
  },
  {
    id: 'a1-plumbing',
    title: 'A1 Plumbing',
    summary: 'A plumbing and heating company in Dundalk, built to load fast and get found in local searches.',
    images: ['work/a1-plumbing.webp'],
    say: 'Plumbing and heating in Dundalk.',
    board: '#0d3a4a',
    letters: '#52d053',
  },
  {
    id: 'garage',
    title: '3D garage',
    concept: true,
    summary: 'A garage website where you can turn a 3D car around and tap the engine, tyres or brakes to see each service.',
    about: ['Customers can compare prices, pick a day and time for a booking, or send an enquiry. The cars are parked all the way down the page.'],
    builtWith: ['React', 'Three.js'],
    images: ['work/garage.webp', 'work/garage-services.webp', 'work/garage-booking.webp', 'work/garage-enquiry.webp'],
    say: 'You can spin the cars around on this one. It is a concept I made.',
    board: '#24160f',
    letters: '#f5dc8a',
  },
  {
    id: 'car-buyer',
    title: 'Car buyer',
    concept: true,
    summary: 'A website that buys any car, damaged or not. Type in the number plate to start an offer.',
    about: ['You tap the damaged parts on a picture of the car, from any side, and say if each one is scratched, dented, broken or rusty. Then a few quick questions finish it off.'],
    builtWith: ['React'],
    images: ['work/car-buyer.webp', 'work/car-buyer-damage.webp', 'work/car-buyer-form.webp'],
    say: 'Tap where the car is damaged and ask for an offer. Another concept.',
    board: '#ffd21f',
    letters: '#17191c',
  },
]

// What he says between the stops.
export const chatter = {
  start: `Hey, I'm ${name}. Keep scrolling, I'll show you around.`,
  walk: 'I build websites. The projects are this way.',
  jump: 'Careful, this bit has jumps.',
  corner: 'That was the night shift. Morning already.',
  ride: "Hop on. We're getting a lift.",
  lift: 'Going up.',
  roof: 'And this is what I build with.',
  websites: "Up here are the other websites I've built.",
  end: "That's the tour, all of it in Three.js. Want one of your own? Email me.",
}
