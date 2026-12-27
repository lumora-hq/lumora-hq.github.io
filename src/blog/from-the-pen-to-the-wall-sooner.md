<!-- {"title": "From the pen to the wall, sooner", "summary": "We timed a line on its way from the pen to the room's screen, then went looking for the slow parts.", "app": "teach", "date": "2026-12-26", "cover": "/assets/img/teach-board.jpg", "small": "/assets/img/blog/teach-board-small.jpg", "position": "50% 72%", "alt": "A grapevine drawn by hand in Lumora Teach, under the words Abide in me"} -->

When someone writes on a whiteboard, the ink is simply there. When they write on an iPad and the room watches a projector, the ink arrives a little later. If it's late enough, the room sees the hand finish a word before the word appears.

Lumora Teach can now send a page to the room through Lumora Present, with no cable. That gave the ink a longer road to travel, so we timed it.

## Send the line, not a film of it

The obvious way to show an iPad on a projector is to film its screen and send the video. Turning pictures into video and back again takes time, and a thin line comes out soft on a large screen.

So Teach doesn't send video. It sends a finished picture of the page now and then, and the line under the pen point by point. Present draws that line itself, as sharply as the room's screen allows.

## Where the time goes

We ran Teach in Apple's iPad simulator and Present on the same Mac, and followed the line from the touch to the display.

| From the touch until | Half arrive within | 95 in 100 arrive within |
|---|---|---|
| Present's output has the point | 6 ms | 17 ms |
| the new picture is handed over | 9 ms | 20 ms |
| the picture is on the display | 29 ms | 41 ms |

Drawing the picture took a tenth of a millisecond. Most of the time went by after our work was done, while the finished picture waited for the display to show it.

That changed our plan. We had meant to look at faster ways to send the points next. On this Mac, sending them was never the slow part.

## Three things we changed

**The line runs slightly ahead.** iPadOS can guess where the pen is about to go. On the room's screen, Teach draws up to 25 ms of that guess. We stop there because a longer guess ran on past the corners.

**Slow screens get a second chance.** Some adapters show a 4K picture only a few dozen times a second. When a screen manages fewer than 45, Teach tries smaller picture sizes and keeps a quicker one if it finds it.

**You can ask for ink sooner.** A switch asks iPadOS to show each picture one refresh earlier. It's off to begin with, because we don't yet know whether the ink stays even on a real iPad.

## Measure your own room

Our numbers leave out the things that differ from church to church: the Wi-Fi, the projector and the pen itself. So Teach has a tool called Measure the Delay.

Connect the room's screen, point the iPad's camera at it, and Teach turns the screen light and dark. The camera sees each change, and Teach works out how late it was. That time includes the cable or AirPlay, and the projector too.

## What we don't know yet

All of this was measured on one Mac, with no Wi-Fi involved. We haven't yet tried any of this, Measure the Delay included, with a real iPad, a real Pencil and a projector in a real room. When we have, we'll publish those numbers, whichever way they come out.

Teach is an early build, and it isn't in the App Store yet.
