import * as c from './content'

const esc = (s: string | number) => String(s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]!)
const link = (href: string, text: string) => `<a class="go" href="${esc(href)}">${esc(text)}</a>`
const bars = (rows: [string, number, string][], max: number, cls = '') =>
  `<ul class="bars ${cls}">${rows
    .map(([n, v, t], i) => `<li${i === (cls === 'first' ? 0 : rows.length - 1) ? ' class="best"' : ''}><span>${esc(n)}</span><b>${esc(t)}</b><i style="width:${((v / max) * 100).toFixed(1)}%"></i></li>`)
    .join('')}</ul>`
const facts = (rows: [string, string][]) => `<dl class="facts">${rows.map(([n, t]) => `<div><dt>${esc(n)}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>`

const hero = () => `
<header class="hero" id="top">
  <nav aria-label="Main">
    <a href="#work">Work</a><a class="wide" href="#more">More projects</a><a class="wide" href="#about">Experience</a><a href="${c.me.resume}">Resume</a><a class="btn" href="#contact">Get in touch</a>
  </nav>
  <div class="intro">
    <h1>Pratyush Nandan</h1>
    <div>
      <p class="role">AI and computer vision engineer</p>
      <p>I build systems that read images, documents and transactions, then I test them hard enough to know when they’re wrong. I’m in Bengaluru, where I’m also a research intern at the Indian Institute of Science.</p>
    </div>
  </div>
  <div id="stage">
    <canvas id="lens" role="img" aria-label="A 3D view inside a neural network. A photo of Bengaluru traffic goes in at one end. Behind it hang 30 translucent sheets, each one a real layer of the network, from sharp edges to coarse blocks. The last picture shows what it found: people, cars, a motorcycle and a truck, each in a red box."></canvas>
    <span id="tip" aria-hidden="true"></span>
  </div>
  <div class="foot">
    <p class="cap">Bengaluru traffic inside YOLOX, an open-source detector. It never learned what an auto is, so it says truck. My own models are below.</p>
    <div class="try-it">
      <button type="button" id="cam">Try it with your camera</button>
      <button type="button" id="back" hidden>Back to the street</button>
      <label class="pick"><input type="file" id="file" accept="image/*" class="vh">Use a photo</label>
      <p id="status" role="status"></p>
    </div>
  </div>
</header>`

const specguard = () => `
<section class="spec" id="specguard">
  <div class="bench">
    <canvas id="board" width="640" height="640" tabindex="0" role="img" aria-label="A circuit board you can damage. Press Enter to damage a random spot with the chosen tool."></canvas>
    <div class="tools" role="group" aria-label="Ways to break the board">
      <button type="button" data-tool="scratch">Scratch</button><button type="button" data-tool="burn">Burn</button><button type="button" data-tool="solder">Solder blob</button><button type="button" data-tool="part">Remove a part</button><button type="button" data-tool="smudge">Smudge</button><button type="button" id="fresh">New board</button>
    </div>
    <p id="finding" role="status"><strong>Clean board</strong> Drag across the board to scratch it.</p>
  </div>
  <div class="txt">
    <h2>Break this board.<br>My model will find the damage.</h2>
    <p>The detector is my own, and it runs on your device. It’s one part of SpecGuard, which also finds the board’s position, reads its serial number and measures each defect before it passes or rejects a board.</p>
    <p>The boards are synthetic. I wrote the generator, and training on its defects raised localization from 80.3 to 90.7 mAP@50:95.</p>
    <h3>Frames per second, same model on a Tesla T4</h3>
    ${bars(c.runtimes.map(([n, v]) => [n, v, String(v)]), 280.1)}
    ${facts([['4.6×', 'lower area error with SAM masks than with boxes'], ['0.983 F1', 'anomaly check that needs one good board and no labels']])}
    ${link(c.repos.specguard, 'SpecGuard on GitHub')}
  </div>
</section>`

const fly = () => `
<section class="fly" id="fly">
  <canvas id="brain" aria-hidden="true"></canvas>
  <div class="tags" aria-hidden="true">
    <span data-tag="eyes"><b>Visual neurons<br>Game state goes in here</b></span>
    <span data-tag="mid"><b>Central brain<br>16 cell types are read out</b></span>
    <span data-tag="cord"><b>Nerve cord<br>Drives the wings</b></span>
  </div>
  <div class="intro">
    <h2>For fun, I taught a fly’s brain to play Flappy Bird</h2>
    <p class="say">6,914 neurons from a real fruit fly, simulated live in your browser and wired as they are in the animal.</p>
  </div>
  <figure class="play">
    <canvas id="game" width="576" height="1024" role="img" aria-label="Flappy Bird, played live by a simulated fruit fly nervous system"></canvas>
    <button id="take" type="button">Fly it yourself</button>
  </figure>
  <p class="cap">I trained only the 17 numbers that decide when to flap. It isn’t a good pilot: over 674 random courses it averages 0.8 pipes, so these are courses it does well on.</p>
</section>`

const clause = () => `
<section class="clause" id="clause">
  <div class="head">
    <h2>ClauseSentinel won’t cite a clause that isn’t there</h2>
    <p>It reads vendor contracts, flags risky terms and drafts the redlines. Every quote is checked against the source text before a person sees it. In testing it caught all 114 fake quotes I planted and passed all 342 real ones. Try to fool a small version of it.</p>
  </div>
  <div class="guard">
    <div class="paper" id="contract">${c.contract.map(([n, t]) => `<p><b>${n}</b> <span>${esc(t)}</span></p>`).join('')}</div>
    <div class="try">
      <label for="quote">Quote the contract</label>
      <textarea id="quote" rows="5" spellcheck="false">${esc(c.quotes[0][1])}</textarea>
      <div class="picks">${c.quotes.map(([n], i) => `<button type="button" data-quote="${i}">${esc(n)}</button>`).join('')}</div>
      <p id="verdict" role="status" data-state="exact"><strong>Verified</strong> Word for word in the contract.</p>
    </div>
  </div>
  <div class="split">
    <div>
      <h3>Right clause ranked first, 127 lawyer-annotated queries</h3>
      ${bars(c.ablation.map(([n, v, t]) => [n, v, `${v.toFixed(1)}% in ${t}`]), 100)}
    </div>
    <div>
      <p>The last step buys 4.7 points and costs almost five seconds at p95 on a laptop CPU. So reranking runs in a background queue, and the interface never waits for it.</p>
      ${link(c.repos.clause, 'ClauseSentinel on GitHub')}
    </div>
  </div>
</section>`

const drift = () => {
  const [a, b, x, s, q] = c.routing[c.routingDefault]
  return `
<section class="drift" id="drift">
  <div class="head">
    <h2>DriftShield knows when it isn’t sure</h2>
    <p>Most fraud models draw one line between approve and block. This one has a third answer: ask for more proof. I replayed three months of bank applications it had never seen. Drag to choose how freely it approves.</p>
  </div>
  <div class="dial">
    <p class="money"><output id="saved" for="route">$${(s / 1e6).toFixed(2)}M</output><span>saved in replay. One fixed cutoff saves $0.92M.</span></p>
    <input id="route" type="range" min="0" max="${c.routing.length - 1}" value="${c.routingDefault}" aria-label="How freely applications are approved">
    <div class="ends"><span>Check more people</span><span>Approve more people</span></div>
    <div class="flow" aria-hidden="true"><i id="f0" style="flex-grow:${a}"></i><i id="f1" style="flex-grow:${b}"></i><i id="f2" style="flex-grow:${x}"></i></div>
    <dl class="ways"><div><dt id="w0">${a.toFixed(1)}%</dt><dd>approved</dd></div><div><dt id="w1">${b.toFixed(1)}%</dt><dd>asked for proof, <span id="w3">${q.toFixed(1)}%</span> of them fraud</dd></div><div><dt id="w2">${x.toFixed(1)}%</dt><dd>blocked</dd></div></dl>
  </div>
  <div class="split">
    <p>Fraud patterns shift, so the system watches its inputs and retrains when they drift. Four retrains over twelve weeks added $95K and took the total to $2.34M. The test data is public: one million applications from the NeurIPS 2022 bank account fraud set.</p>
    <div>${facts([['0.083 ms', 'p99 for one decision on a CPU'], ['175 KB', 'model size']])}${link(c.repos.drift, 'DriftShield on GitHub')}</div>
  </div>
</section>`
}

const stitch = () => `
<section class="stitch" id="work">
  <canvas id="mosaic" role="img" aria-label="A replay of drone photos being stitched. Each photo drops from the camera position that was worked out for it, lands on the field, overlaps its neighbours and is trimmed until all of them form one map of a farm."></canvas>
  <div class="say">
    <h2>335 drone photos in, one map out</h2>
    <p>My pipeline works out where the camera was for every photo, then lays the photos down, balances their colours and picks the seams. This is a replay of a real run: each photo falls along its own line of sight and lands where the maths put it.</p>
    <div class="deck">
      <p id="count">Loading the photos</p>
      <input type="range" id="placed" min="0" max="328" value="0" aria-label="Photos placed">
      <div class="tools">
        <button type="button" id="play">Play</button>
        <button type="button" data-look="map" aria-pressed="true">Colour</button>
        <button type="button" data-look="seams" aria-pressed="false">Seams</button>
        <button type="button" data-look="infrared" aria-pressed="false">Infrared</button>
      </div>
    </div>
  </div>
  <div id="field"></div>
  <div class="notes">
    ${facts([['328 of 335', 'photos placed'], ['0.51 px', 'typical error on points kept out of the fit'], ['7 cm', 'of ground per pixel, 47 megapixels in all']])}
    <p class="src">Camera positions use COLMAP. Photos: MicaSense RedEdge sample survey.</p>
  </div>
</section>`

const krishi = () => `
<section class="krishi" id="krishi">
  <div class="say">
    <h2>Krishi-Sathi turns a satellite pass into a text message</h2>
    <p>It reads Sentinel-2 images of a farm, estimates how wet the soil is, and tells the farmer whether to water tonight. The images and weather here are real, and my model is running in your browser. Touch the farm to read any spot.</p>
    <div class="picks" role="group" aria-label="Place">${['nashik', 'ludhiana', 'varanasi', 'bhopal', 'hyderabad', 'coimbatore'].map((k, i) => `<button type="button" data-place="${k}" aria-pressed="${i === 0}">${k[0].toUpperCase()}${k.slice(1)}</button>`).join('')}</div>
    <p id="pass" class="src">Pilot sites from the project. Sentinel-2 passes over each about every five days.</p>
  </div>
  <div id="sky">
    <canvas id="orbit" role="img" aria-label="Sentinel-2 satellites circle the Earth, then the view drops to a real farm in India. A satellite passes over and scans it, first as a photo, then as plant health, then as estimated soil moisture, with wetter ground standing taller."></canvas>
  </div>
  <div class="phone">
    <div class="picks" role="group" aria-label="Layer"><button type="button" data-layer="0" aria-pressed="true">Photo</button><button type="button" data-layer="1" aria-pressed="false">Plant health</button><button type="button" data-layer="2" aria-pressed="false">Soil moisture</button></div>
    <dl><div><dt>Plant health (NDVI)</dt><dd id="health">–</dd></div><div><dt>Soil moisture estimate</dt><dd id="wet">–</dd></div></dl>
    <label for="rain">Rain that week: <output id="mm" for="rain">–</output></label>
    <input type="range" id="rain" min="0" max="60" value="0">
    <p id="sms" aria-live="polite">The text message shows up here once the satellite has passed.</p>
    <div class="picks" role="group" aria-label="Language">${[['en', 'English'], ['hi', 'हिन्दी'], ['pa', 'ਪੰਜਾਬੀ'], ['kn', 'ಕನ್ನಡ'], ['te', 'తెలుగు']].map(([k, n], i) => `<button type="button" data-lang="${k}" lang="${k}" aria-pressed="${i === 0}">${n}</button>`).join('')}</div>
  </div>
  <p class="src last">The moisture model is a formula, not yet checked against soil probes. Contains modified Copernicus Sentinel data 2026. Weather: Open-Meteo. <a href="https://github.com/pratyush-n/krishi-sathi">Krishi-Sathi on GitHub</a></p>
</section>`

const canopy = () => `
<section class="canopy">
  <div class="txt">
    <h2>Tree height, measured from orbit</h2>
    <p>I combined NISAR radar with open satellite data to map canopy height and biomass around Bengaluru. NASA’s GEDI laser is the ground truth, and the model is scored only on 4 km blocks it never saw in training. There, its error is 25% lower than Meta and WRI’s global map refitted to the same area.</p>
    <h3>Typical error in metres. Shorter is better.</h3>
    ${bars(c.canopy.map(([n, v]) => [n, v, `${v.toFixed(2)} m`]), 5.95, 'first')}
    <p>It still reads trees over 15 m about 2.8 m too short.</p>
    ${link(c.repos.nisar, 'Canopy maps on GitHub')}
  </div>
  <figure><img src="/img/height.webp" width="560" height="560" loading="lazy" alt="Map of tree height over a 56 by 56 km area. A dense forest shows dark green in the north-east."><figcaption>56 × 56 km near Bidadi, Karnataka. Darker is taller.</figcaption></figure>
</section>`

const edu = () => `
<section class="edu">
  <div class="txt">
    <h2>Education should be free, so I wrote 741 pages of it</h2>
    <p>Mathematics and physics from the basics to general relativity, with proofs, worked problems and 16 labs that run in the browser. No ads and no sign-up.</p>
    ${facts([['99', 'chapters'], ['23,603', 'equations, checked on every build'], ['16', 'interactive labs']])}
    <p class="two">${link(c.eduSite, 'Read it')}${link(c.repos.edu, 'Source on GitHub')}</p>
  </div>
  <div class="pages"><img src="/img/edu-reader.webp" width="1400" height="875" loading="lazy" alt="A chapter on linear algebra in the online reader"><img src="/img/edu-physics.webp" width="1400" height="875" loading="lazy" alt="The physics lab simulating a relativistic orbit"></div>
</section>`

const more = () => `
<section class="more" id="more">
  <h2>More projects</h2>
  <ul>${c.more
    .map((p) => `<li><h3>${p.url ? `<a href="${p.url}">${esc(p.name)}</a>` : esc(p.name)}</h3><p>${esc(p.what)}</p><p class="res">${esc(p.result)}${p.live ? ` <a href="${p.live}">See it live</a>` : ''}</p></li>`)
    .join('')}</ul>
</section>`

const about = () => `
<section class="about" id="about">
  <h2>Experience</h2>
  <div class="jobs">${c.jobs
    .map((j) => `<article><div><h3>${esc(j.where)}</h3><p>${esc(j.role)}</p><p>${esc(j.when)}</p></div>${j.did.length ? `<ul>${j.did.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}</article>`)
    .join('')}</div>
  <div class="cols">
    <div><h3>Awards and certificates</h3><dl>${c.awards.map(([n, t]) => `<div><dt>${esc(n)}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl></div>
    <div><h3>What I work with</h3><dl>${c.tools.map(([n, t]) => `<div><dt>${esc(n)}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl></div>
  </div>
</section>`

const contact = () => `
<footer class="contact" id="contact">
  <h2>I’m looking for AI, computer vision and MLOps roles</h2>
  <p class="mail"><a href="mailto:${c.me.email}">${c.me.email}</a><button type="button" id="copy" data-copy="${c.me.email}">Copy</button></p>
  <p class="else"><a href="tel:${c.me.phone.replace(/\s/g, '')}">${c.me.phone}</a><a href="${c.me.github}">GitHub</a><a href="${c.me.linkedin}">LinkedIn</a><a href="${c.me.resume}">Resume, 1 page</a><a href="${c.me.resumeLong}">Resume, 2 pages</a></p>
  <p class="src">Street photo: <a href="https://commons.wikimedia.org/wiki/File:Road_in_India_(5472802655).jpg">Patrick Nouhailler</a>, <a href="https://creativecommons.org/licenses/by-sa/2.0/">CC BY-SA 2.0</a>, cropped, with number plates blurred. Earth: NASA. Fly wiring and anatomy: male CNS connectome v1.0, Janelia FlyEM. Neuron positions are real; the faint ones aren’t simulated.</p>
</footer>`

export const render = () =>
  `<a class="skip" href="#work">Skip to work</a>${hero()}<main>${stitch()}${clause()}${krishi()}${specguard()}${drift()}${canopy()}${edu()}${fly()}${more()}${about()}</main>${contact()}`
