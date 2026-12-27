<!-- {"title": "Bad Wi-Fi is the normal case", "summary": "What happens to a page of notes when the network stands still, and the two places where we made it carry on.", "app": "present", "date": "2026-12-26", "cover": "/assets/img/blog/water.jpg", "small": "/assets/img/blog/water-small.jpg", "alt": "A drop falling into still water, and the rings spreading from it"} -->

On a quiet weekday, the church Wi-Fi is fine. Then the doors open and the room fills with phones. That's the network a speaker's iPad has to work on.

Lumora Present can show a page from Lumora Teach on the room's screens while the speaker writes. On a good network, that was already quick. So we made the network worse on purpose.

## Making it bad

We set up a poor connection on a Mac and sent a page through it. We tried a slow link, a faster one and one that lost three packets in every hundred. Then we cut the connection for a moment and brought it back. Two things went wrong.

## The picture was blocking the pen

Teach sends two kinds of thing: a full picture of the page now and then, and the points of the line being drawn. Both travel over one connection. A picture can be half a megabyte. A point is tiny.

On a slow link, the points were stuck in a queue behind the picture. The pen moved, and the room saw nothing until the whole picture was through.

The cause was one number. Present let up to a megabyte of a picture be on its way at once, which was enough for all of it. We cut that to 32 kilobytes, so the points now slip in between the pieces.

| Network | 95 in 100 updates within, before | After |
|---|---|---|
| 8 Mbit/s | 277 ms | 26 ms |
| 20 Mbit/s | 181 ms | 18 ms |
| 3 in 100 packets lost | 263 ms | 48 ms |

## Coming back looked like an attack

The second problem showed up after a cut. While the network is down, the pen keeps moving and the points pile up. When it comes back, they all arrive together.

Present limits how much a device may send at once, so that a faulty one can't flood it. The limit was 240 updates. A long enough cut went over it, and Present ended the page's connection just when it had recovered.

It now accepts 1,200 at once, which is five seconds of writing at the fastest rate it allows. The steady limit hasn't changed.

## What the room sees

If the iPad drops off the network altogether, the page stays on the screens as it was. The producer is told, and decides when to take it down. When the iPad comes back, the old page stays up until the new one is ready.

A frozen page is a small problem. A blank wall in the middle of a message is a big one.

## What we left alone

We also tried UDP, which doesn't wait for lost packets the way our connection does. In most of our tests, the two were within a few milliseconds of each other. UDP did better when many packets were lost in a row.

After a cut of a third of a second, our connection could stand still for up to about a second. UDP might shorten that. We'd like to see it happen in a real building before we add a second way to send things.

Every number here comes from a simulated network. The next test is an iPad on a church's own Wi-Fi.
