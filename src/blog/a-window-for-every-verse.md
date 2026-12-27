<!-- {"title": "A window for every verse", "summary": "The stained glass on Display's page isn't a set of pictures. Each window is drawn in code, pane by pane, to suit the words that go over it.", "standfirst": "The stained glass in Display's playground has no picture files behind it. Your browser draws every window, pane by pane.", "app": "display", "date": "2026-12-27", "cover": "/assets/img/blog/star.jpg", "position": "80% 0%", "alt": "A stained-glass window: one bright star over a dark sea"} -->

Start the service in [Display's playground](/display/#playground) and the screens around the building follow Lumora Present, slide by slide. In the first version every slide had the same plain background. It did the job, and nobody would have looked at it twice.

So we gave each slide a window of its own.

## Start with one point

Every window begins where its light is: a sun, a star, the middle of a rose. Rings of points go round it, and each point is pushed a little out of line, so that no two panes are quite alike.

The rings get further apart as they go out. That puts small panes close to the light, where the eye goes, and large quiet ones in the corners.

<figure class="stages wide" data-tour>
<div class="stages__shots">
<div class="stages__shot is-on" data-shot><img src="/assets/img/blog/step1.jpg" width="1400" height="788" alt="The star window: points" loading="lazy"><p>Eleven rings round the star, with 26 points on each, every one nudged out of line.</p></div>
<div class="stages__shot" data-shot><img src="/assets/img/blog/step2.jpg" width="1400" height="788" alt="The star window: panes" loading="lazy"><p>Neighbouring points are joined into triangles. The thick line between them is the lead.</p></div>
<div class="stages__shot" data-shot><img src="/assets/img/blog/step3.jpg" width="1400" height="788" alt="The star window: colour" loading="lazy"><p>Each pane takes its colour from its distance to the star.</p></div>
<div class="stages__shot" data-shot><img src="/assets/img/blog/step4.jpg" width="1400" height="788" alt="The star window: scene" loading="lazy"><p>The sea is a second window, cut along a wave. Panes under the star turn gold.</p></div>
<div class="stages__shot" data-shot><img src="/assets/img/blog/step5.jpg" width="1400" height="788" alt="The star window: words" loading="lazy"><p>A soft shade goes behind the verse, and one word is set large.</p></div>
</div>
<div class="stages__tabs" role="tablist" aria-label="Stage of drawing"><button type="button" role="tab" aria-selected="true">Points</button><button type="button" role="tab" aria-selected="false">Panes</button><button type="button" role="tab" aria-selected="false">Colour</button><button type="button" role="tab" aria-selected="false">Scene</button><button type="button" role="tab" aria-selected="false">Words</button></div>
</figure>

## Colour by distance

A pane's colour depends on how far it is from the light. Near the star the glass is a clear blue. Towards the edges it falls away almost to black. A little chance goes in as well, because real glass is never even.

It is the same chance every time, though. Each window starts from a fixed number, so the one you see today is the one you will see next week.

```js
const dice = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

// The star’s window: d is how far a pane is from the light.
const colour = (d, chance) => {
  const hue = 228 - d / 18 + (chance() - 0.5) * 26;
  const light = Math.max(12, 52 - d / 17) + (chance() - 0.5) * 9;
  return `hsl(${hue} 62% ${light}%)`;
};
```

<p class="note">Shortened from the script on Display’s page.</p>

## Eight slides, eight windows

The service in the playground has eight slides, and each window takes its scene from the words. "I once was lost, but now am found" gets a star over the sea, with its light on the water. "I am the vine" is all leaves. On the next slide, "much fruit", the grapes have come.

<ul class="windows wide">
<li><img src="/assets/img/blog/window-0.jpg" width="640" height="360" alt="" loading="lazy"><span>Good morning</span></li>
<li><img src="/assets/img/blog/window-1.jpg" width="640" height="360" alt="" loading="lazy"><span>Amazing grace</span></li>
<li><img src="/assets/img/blog/window-2.jpg" width="640" height="360" alt="" loading="lazy"><span>Found</span></li>
<li><img src="/assets/img/blog/window-3.jpg" width="640" height="360" alt="" loading="lazy"><span>My fears relieved</span></li>
<li><img src="/assets/img/blog/window-4.jpg" width="640" height="360" alt="" loading="lazy"><span>Grace appear</span></li>
<li><img src="/assets/img/blog/window-5.jpg" width="640" height="360" alt="" loading="lazy"><span>I am the vine</span></li>
<li><img src="/assets/img/blog/window-6.jpg" width="640" height="360" alt="" loading="lazy"><span>Much fruit</span></li>
<li><img src="/assets/img/blog/window-7.jpg" width="640" height="360" alt="" loading="lazy"><span>Bless thee</span></li>
</ul>

## The words come first

Stained glass is busy, and a verse has to be read from the back row. So a soft shade sits behind the words, darkest in the middle and gone before the edges. One phrase on each slide is set large, and the rest stays plain and white.

If you notice the window before you have read the line, we got it wrong.

## What is in the app

These windows belong to the demo on our website. Lumora Display doesn't come with them as ready-made designs. What it does do is the part underneath: pair it with Present, and when the operator takes the next slide, the screens you choose change too.

<div class="btns"><a class="btn btn--primary" href="/display/#playground">Try the playground</a><a class="btn btn--ghost" href="/assets/play.js">Read the script <span class="arrow">→</span></a></div>
