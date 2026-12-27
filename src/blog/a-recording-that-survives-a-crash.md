<!-- {"title": "A recording that survives a crash", "summary": "The power goes in the middle of the message. How Live writes the file, and what is still on the disk.", "app": "live", "date": "2026-12-25", "cover": "/assets/img/live-mix.jpg", "small": "/assets/img/blog/live-mix-small.jpg", "position": "50% 0%", "alt": "Lumora Live during a service: the cameras, the picture going out and the sound mixer"} -->

You can run a stream again next week. You can't ask for the same baptism twice. Of everything Lumora Live does, the recording is the part that has to be there afterwards.

## Why a video file breaks

A video file needs an index: a list that says where each picture and each bit of sound can be found. The simplest way to record is to write the pictures as they come and add the index at the end.

That works until there is no end. If the app crashes an hour in, the disk holds an hour of video and no index. The file is large, and an ordinary player won't open it.

## An index every two seconds

Live doesn't wait for the end. Every two seconds it closes off a piece of the recording and writes it to the disk with an index of its own. The file is always a row of finished pieces.

If Live stops without warning, the pieces already written still play. You lose what came after the last one, which is about two seconds.

The same goes for every file Live is making. You can record the programme, a clean copy without the graphics, and up to eight cameras or other sources on their own. Each is written the same way.

## We crash it on purpose

One of our tests starts a recording, waits six seconds, and then kills it in the hardest way macOS allows. Live gets no warning and no chance to tidy up. The test then opens the file and checks that the pictures and the sound are really there.

A second test does this with four files recording at once. When we last ran it, all four played, with about six seconds in each.

## The other way to lose a recording

While testing on a very busy Mac, we found a quieter problem. Live would ask macOS to finish a file when someone pressed Stop, and now and then macOS never answered. Live kept waiting. The next time someone pressed Record, nothing happened until Live was restarted.

Now Live waits eight seconds and moves on. The file was written in pieces, so what's there still plays, and Live is ready to record again.

If pictures are missing from a recording because the Mac couldn't keep up, Live counts them and shows you the number.

## What this can't do

Killing the app isn't the same as pulling the plug. In a power cut, the disk itself may lose the last thing it was given, and we haven't tested that yet. If your building's power is unreliable, a small battery backup for the Mac and the disk is still worth having.

This also protects the file, not the disk it's on. For a service you can't repeat, keep a second copy somewhere else.

Lumora Live is pre-alpha, and it hasn't been used in a church service yet. Please don't make it your only recording until it has.
